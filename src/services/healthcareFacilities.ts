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

const fallbackOverpassUrls = ['https://overpass-api.de/api/interpreter'];
const requestTimeoutMs = 8000;
const cacheDurationMs = 5 * 60 * 1000;
const facilitiesCache = new Map<string, { facilities: ExternalFacility[]; expiresAt: number }>();

class OverpassRequestError extends Error {
  constructor(message: string, readonly retryable: boolean, readonly diagnostic: string) {
    super(message);
    this.name = 'OverpassRequestError';
  }
}

export class NearbyFacilitySearchError extends Error {
  constructor(message: string, readonly diagnostics: string) {
    super(message);
    this.name = 'NearbyFacilitySearchError';
  }
}

function safeProviderMessage(message: string): string | undefined {
  const safeMessage = message
    .replace(/(^|[^0-9])[-+]?\d{1,3}\.\d{4,}(?=$|[^0-9])/g, '$1[redacted]')
    .trim()
    .slice(0, 500);
  return safeMessage || undefined;
}

function providerMessage(body: string): string | undefined {
  try {
    const payload: unknown = JSON.parse(body);
    if (payload && typeof payload === 'object' && 'remark' in payload && typeof payload.remark === 'string') {
      return safeProviderMessage(payload.remark);
    }
  } catch {
    const htmlError = body.match(/<strong[^>]*>\s*Error\s*<\/strong>\s*:\s*([\s\S]*?)<\/p>/i)?.[1];
    if (htmlError) {
      const message = htmlError
        .replace(/<[^>]*>/g, ' ')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\s+/g, ' ');
      return safeProviderMessage(message);
    }
  }
  return undefined;
}

function responseDiagnostic(url: URL, status: number, contentType: string, body: string): string {
  const message = providerMessage(body);
  return [
    `endpoint=${url.origin}${url.pathname}`,
    `httpStatus=${status}`,
    `contentType=${contentType}`,
    ...(message ? [`providerMessage=${message}`] : []),
  ].join(' | ');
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
    throw new OverpassRequestError('The nearby facility service URL is invalid.', true, 'endpoint URL is invalid');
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

    let responseBody: string;
    try {
      responseBody = await response.text();
    } catch {
      const diagnostic = `endpoint=${url.origin}${url.pathname} | httpStatus=${response.status} | response body unreadable`;
      throw new OverpassRequestError(
        `Nearby facility service ${url.host} returned an unreadable response body.`,
        true,
        diagnostic,
      );
    }
    const contentType = response.headers.get('content-type') || 'unknown content type';
    const diagnostic = responseDiagnostic(url, response.status, contentType, responseBody);

    if (!response.ok) {
      const retryable = response.status === 408 || response.status === 429 || response.status >= 500;
      const message = providerMessage(responseBody);
      throw new OverpassRequestError(
        `Nearby facility service ${url.host} returned HTTP ${response.status}${message ? `: ${message}` : '.'}`,
        retryable,
        diagnostic,
      );
    }

    let payload: unknown;
    try {
      payload = JSON.parse(responseBody.replace(/^\uFEFF/, '').trim());
    } catch {
      const message = providerMessage(responseBody);
      throw new OverpassRequestError(
        `Nearby facility service ${url.host} returned non-JSON data (${contentType})${message ? `: ${message}` : '.'}`,
        true,
        diagnostic,
      );
    }
    const message = providerMessage(responseBody);
    if (message) {
      throw new OverpassRequestError(`Nearby facility service ${url.host} reported an error: ${message}`, true, diagnostic);
    }
    if (!payload || typeof payload !== 'object' || !('elements' in payload) || !Array.isArray(payload.elements)) {
      throw new OverpassRequestError(
        `Nearby facility service ${url.host} returned an unexpected response.`,
        true,
        diagnostic,
      );
    }
    const elements = payload.elements.filter(
      (element): element is OverpassElement => !!element && typeof element === 'object' && !Array.isArray(element),
    );
    return facilitiesFrom({ elements });
  } catch (error) {
    if (signal?.aborted) throw error;
    if (error instanceof OverpassRequestError) throw error;
    const detail = error instanceof Error ? error.message : 'unknown network error';
    throw new OverpassRequestError(
      timedOut ? 'Nearby facility search timed out.' : `Nearby facility service could not be reached: ${detail}`,
      true,
      `endpoint=${url.origin}${url.pathname} | ${timedOut ? 'request timed out' : `networkError=${detail}`}`,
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
  const diagnostics: string[] = [];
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
      diagnostics.push(error instanceof OverpassRequestError
        ? error.diagnostic
        : `endpoint=${endpoint} | error=${lastError.message}`);
    }
  }
  const diagnosticText = diagnostics.join('\n');
  console.error('[nearby-facilities] all Overpass providers failed:\n' + diagnosticText);
  throw new NearbyFacilitySearchError(
    `Nearby facility search is temporarily unavailable. ${lastError?.message || 'Try again shortly.'}`,
    diagnosticText || 'No Overpass provider returned a usable response.',
  );
}
