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

export async function discoverHealthcareFacilities(
  latitude: number,
  longitude: number,
  radiusMeters = 8000,
  signal?: AbortSignal,
): Promise<ExternalFacility[]> {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error('A valid incident location is required to search nearby facilities.');
  }
  const radius = Math.max(1000, Math.min(15000, Math.round(radiusMeters)));
  const around = `(around:${radius},${latitude},${longitude})`;
  const query = `[out:json][timeout:25];(nwr${around}["amenity"~"^(hospital|clinic|doctors|pharmacy|dentist)$"];nwr${around}["healthcare"~"^(hospital|clinic|doctor|pharmacy|centre|center|dentist|health_centre|health_center)$"];);out center tags;`;
  const { overpassUrl } = await getMapProviderConfig();
  const url = new URL(overpassUrl);
  url.searchParams.set('data', query);
  const response = await fetch(url, { signal });
  if (!response.ok) {
    throw new Error(response.status === 429 || response.status === 504
      ? 'Nearby facility search is busy. Wait briefly and try again.'
      : `Nearby facility search failed (HTTP ${response.status}). Try again later.`);
  }
  let payload: OverpassResponse;
  try {
    payload = await response.json() as OverpassResponse;
  } catch {
    throw new Error('Nearby facility search returned unreadable data. Try again later.');
  }
  if (!Array.isArray(payload.elements)) {
    throw new Error('Nearby facility search returned an unexpected response. Try again later.');
  }

  const facilities = new Map<string, ExternalFacility>();
  for (const element of payload.elements) {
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
