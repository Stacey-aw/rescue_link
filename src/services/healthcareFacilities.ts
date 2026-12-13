import { getMapProviderConfig } from '@/services/mapProviders';
import type { ExternalFacility } from '@/types';

interface OverpassElement {
  type?: string;
  id?: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
}

const categoryLabels: Record<string, string> = {
  hospital: 'Hospital',
  clinic: 'Clinic',
  doctors: 'Medical centre',
  doctor: 'Medical centre',
  pharmacy: 'Pharmacy',
  dentist: 'Dental clinic',
  health_centre: 'Health centre',
  health_center: 'Health centre',
  healthcare_hospital: 'Hospital',
  healthcare_clinic: 'Clinic',
  healthcare_pharmacy: 'Pharmacy',
  healthcare_centre: 'Health centre',
  healthcare_center: 'Health centre',
  healthcare_doctor: 'Medical centre',
  healthcare_dentist: 'Dental clinic',
};

const fallbackOverpassUrls = ['https://overpass.kumi.systems/api/interpreter'];
const requestTimeoutMs = 8000;
const cacheDurationMs = 5 * 60 * 1000;
const facilitiesCache = new Map<string, { facilities: ExternalFacility[]; expiresAt: number }>();

class OverpassRequestError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
    this.name = 'OverpassRequestError';
  }
}

function categoryFor(tags: Record<string, string>): string {
  const amenity = tags.amenity?.toLowerCase();
  const healthcare = tags.healthcare?.toLowerCase();
  return (amenity && categoryLabels[amenity])
    || (healthcare && categoryLabels[`healthcare_${healthcare}`])
    || 'Healthcare facility';
}

function addressFor(tags: Record<string, string>): string | undefined {
  if (tags['addr:full']) return tags['addr:full'];
  const street = [tags['addr:housenumber'], tags['addr:street']].filter(Boolean).join(' ');
  const locality = [tags['addr:suburb'], tags['addr:city'], tags['addr:county']].filter(Boolean).join(', ');
  const address = [street, locality].filter(Boolean).join(', ');
  return address || undefined;
}

function facilitiesFrom(payload: OverpassResponse): ExternalFacility[] {
  const facilities = new Map<string, ExternalFacility>();
  for (const element of payload.elements || []) {
    const tags = element.tags;
    const lat = element.lat ?? element.center?.lat;
    const lon = element.lon ?? element.center?.lon;
    if (!tags || !element.type || !Number.isInteger(element.id) || !Number.isFinite(lat) || !Number.isFinite(lon)) continue;
    const category = categoryFor(tags);
    if (category === 'Healthcare facility' && tags.healthcare !== 'yes') continue;
    const id = `${element.type}/${element.id}`;
    facilities.set(id, {
      id,
      name: tags.name?.trim() || category,
      category,
      latitude: lat!,
      longitude: lon!,
      address: addressFor(tags),
      source: 'openstreetmap',
    });
  }
  return Array.from(facilities.values());
}

async function fetchFacilities(endpoint: string, query: string, signal?: AbortSignal): Promise<ExternalFacility[]> {
  if (signal?.aborted) throw new Error('Nearby facility search was cancelled.');

  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    throw new OverpassRequestError('The nearby facility service URL is invalid.', true);
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, requestTimeoutMs);
  const abortRequest = () => controller.abort();
  signal?.addEventListener('abort', abortRequest, { once: true });

  try {
    const response = await fetch(url, {
      method: 'POST',
      body: new URLSearchParams({ data: query }),
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!response.ok) {
      const retryable = response.status === 408 || response.status === 429 || response.status >= 500;
      throw new OverpassRequestError(`Nearby facility service returned HTTP ${response.status}.`, retryable);
    }

    let responseBody: string;
    try {
      responseBody = await response.text();
    } catch {
      throw new OverpassRequestError(`Nearby facility service ${url.host} returned an unreadable response body.`, true);
    }

    let payload: unknown;
    try {
      payload = JSON.parse(responseBody.replace(/^\uFEFF/, '').trim());
    } catch {
      const contentType = response.headers.get('content-type') || 'unknown content type';
      throw new OverpassRequestError(
        `Nearby facility service ${url.host} returned non-JSON data (${contentType}).`,
        true,
      );
    }
    if (!payload || typeof payload !== 'object' || !('elements' in payload) || !Array.isArray(payload.elements)) {
      throw new OverpassRequestError(`Nearby facility service ${url.host} returned an unexpected response.`, true);
    }
    const elements = payload.elements.filter(
      (element): element is OverpassElement => !!element && typeof element === 'object' && !Array.isArray(element),
    );
    return facilitiesFrom({ elements });
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof OverpassRequestError) throw error;
    throw new OverpassRequestError(
      timedOut ? 'Nearby facility search timed out.' : 'Nearby facility service could not be reached.',
      true,
    );
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abortRequest);
  }
}

export async function discoverHealthcareFacilities(
  latitude: number,
  longitude: number,
  radiusMeters = 8000,
  signal?: AbortSignal,
  forceRefresh = false,
): Promise<ExternalFacility[]> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('A valid incident location is required to search nearby facilities.');
  }
  const radius = Math.max(1000, Math.min(15000, Math.round(radiusMeters)));
  const cacheKey = `${latitude.toFixed(5)},${longitude.toFixed(5)}:${radius}`;
  if (signal?.aborted) throw new Error('Nearby facility search was cancelled.');
  if (!forceRefresh) {
    const cached = facilitiesCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) return cached.facilities;
    if (cached) facilitiesCache.delete(cacheKey);
  }

  const around = `(around:${radius},${latitude},${longitude})`;
  const query = `[out:json][timeout:8];(nwr${around}["amenity"~"^(hospital|clinic|doctors|pharmacy|dentist)$"];nwr${around}["healthcare"~"^(hospital|clinic|doctor|pharmacy|centre|center|dentist|health_centre|health_center)$"];);out center tags;`;
  const { overpassUrl } = await getMapProviderConfig();
  const endpoints = [...new Set([overpassUrl, ...fallbackOverpassUrls])];
  let lastError: Error | undefined;
  for (const endpoint of endpoints) {
    try {
      const facilities = await fetchFacilities(endpoint, query, signal);
      if (facilitiesCache.size >= 24) {
        const oldestKey = facilitiesCache.keys().next();
        if (!oldestKey.done) facilitiesCache.delete(oldestKey.value);
      }
      facilitiesCache.set(cacheKey, { facilities, expiresAt: Date.now() + cacheDurationMs });
      return facilities;
    } catch (error) {
      if (signal?.aborted) throw error;
      if (error instanceof OverpassRequestError && !error.retryable) throw error;
      lastError = error instanceof Error ? error : new Error('Unknown nearby facility search failure.');
    }
  }
  throw new Error(`Nearby facility search is temporarily unavailable. ${lastError?.message || 'Try again shortly.'}`);
}
