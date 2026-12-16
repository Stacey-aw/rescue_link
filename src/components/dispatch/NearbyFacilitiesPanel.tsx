import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Building2, Copy, Loader2, MapPin, Search } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardBody } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/primitives/skeleton';
import { LocationMap, type FacilityMapMarker, type PatientLocation } from '@/components/dispatch/LocationMap';
import { discoverHealthcareFacilities, NearbyFacilitySearchError } from '@/services/healthcareFacilities';
import { haversineDistance } from '@/services/hospitalMatching';
import type { ExternalFacility, Hospital } from '@/types';

interface NearbyFacilitiesPanelProps {
  location: PatientLocation;
  hospitals: Hospital[];
  selectedFacilityId: string | null;
  onSelect: (facility: ExternalFacility) => void;
}

function isRegisteredPartner(facility: ExternalFacility, hospitals: Hospital[]): boolean {
  const normalize = (value: string) => value.toLocaleLowerCase().replace(/[^a-z0-9]/g, '');
  return hospitals.some((hospital) => normalize(hospital.name) === normalize(facility.name)
    || haversineDistance(hospital.latitude, hospital.longitude, facility.latitude, facility.longitude) < 0.1);
}

export function NearbyFacilitiesPanel({ location, hospitals, selectedFacilityId, onSelect }: NearbyFacilitiesPanelProps) {
  const [facilities, setFacilities] = useState<ExternalFacility[]>([]);
  const [query, setQuery] = useState('');
  const [radius, setRadius] = useState(8000);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [errorDetails, setErrorDetails] = useState('');
  const [copyStatus, setCopyStatus] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    setErrorDetails('');
    setCopyStatus('');
    const debounce = window.setTimeout(() => {
      setFacilities([]);
      void discoverHealthcareFacilities(location.latitude, location.longitude, radius, controller.signal, refresh > 0)
        .then(setFacilities)
        .catch((cause: unknown) => {
          if (controller.signal.aborted) return;
          setError(cause instanceof Error ? cause.message : 'Nearby facilities could not be loaded.');
          setErrorDetails(cause instanceof NearbyFacilitySearchError
            ? cause.diagnostics
            : cause instanceof Error ? cause.message : 'Unknown nearby facility search error.');
        })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 400);
    return () => {
      window.clearTimeout(debounce);
      controller.abort();
    };
  }, [location.latitude, location.longitude, radius, refresh]);

  const results = useMemo(() => facilities
    .filter((facility) => !isRegisteredPartner(facility, hospitals))
    .map((facility) => ({
      facility,
      distance: haversineDistance(location.latitude, location.longitude, facility.latitude, facility.longitude),
    }))
    .filter(({ facility }) => `${facility.name} ${facility.category} ${facility.address || ''}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.distance - b.distance), [facilities, hospitals, location.latitude, location.longitude, query]);
  const markers: FacilityMapMarker[] = results.map(({ facility }) => ({
    id: facility.id,
    latitude: facility.latitude,
    longitude: facility.longitude,
    label: facility.name,
    category: facility.category,
    detail: 'Not a Rescue Link Health Partner',
  }));
  const copyErrorDetails = async () => {
    setCopyStatus('');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard access is unavailable in this browser.');
      await navigator.clipboard.writeText(errorDetails || error);
      setCopyStatus('Error details copied.');
    } catch (cause) {
      setCopyStatus(cause instanceof Error ? `Copy failed: ${cause.message}` : 'Copy failed. Select and copy the details above.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search nearby facility names or categories</span>
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} className="input pl-9" placeholder="Search nearby facilities or categories" />
        </label>
        <label className="flex items-center gap-2 text-sm text-navy-600">
          Search radius
          <select className="input w-auto" value={radius} onChange={(event) => setRadius(Number(event.target.value))}>
            <option value={3000}>3 km</option>
            <option value={8000}>8 km</option>
            <option value={15000}>15 km</option>
          </select>
        </label>
        <Button type="button" variant="secondary" onClick={() => setRefresh((value) => value + 1)} disabled={loading}>
          {loading ? <Loader2 size={16} className="animate-spin" /> : <Search size={16} />}
          Refresh
        </Button>
      </div>

      <p className="text-xs text-navy-500">Results are OpenStreetMap listings, not verified by Rescue Link. This search sends the selected incident coordinates to a public Overpass service and may retry through a fallback provider. No availability, capacity, or emergency acceptance is provided.</p>
      <div className="space-y-3" aria-live="polite">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-navy-900">Nearby facilities</h3>
          {!loading && !error && <span className="text-xs text-navy-500">{results.length} found</span>}
        </div>
        {error ? (
          <div className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900" role="alert">
            <p>{error}</p>
            {errorDetails && (
              <>
                <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-white/70 p-2 text-xs">{errorDetails}</pre>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button type="button" size="sm" variant="secondary" onClick={() => void copyErrorDetails()}>
                    <Copy size={14} /> Copy error details
                  </Button>
                  {copyStatus && <span role="status">{copyStatus}</span>}
                </div>
              </>
            )}
          </div>
        ) : loading ? (
          <div className="space-y-3" role="status" aria-label="Searching nearby facilities">
            {Array.from({ length: 2 }, (_, index) => (
              <Card key={index}><CardBody className="space-y-3">
                <Skeleton className="h-5 w-2/3" />
                <Skeleton className="h-4 w-1/2" />
                <Skeleton className="h-10 w-36" />
              </CardBody></Card>
            ))}
          </div>
        ) : !results.length ? (
          <Card><CardBody><p className="py-4 text-center text-sm text-navy-500">No external healthcare facilities matched this search. Try a wider radius or another search term.</p></CardBody></Card>
        ) : (
          <div className="space-y-3">
            {results.map(({ facility, distance }) => {
              const selected = selectedFacilityId === facility.id;
              return (
                <Card key={facility.id} className={selected ? 'border-accent ring-2 ring-accent/20' : ''}>
                  <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Building2 size={16} className="text-navy-500" />
                        <h3 className="font-semibold text-navy-950">{facility.name}</h3>
                        <Badge variant="neutral">{facility.category}</Badge>
                      </div>
                      <p className="mt-1 flex items-start gap-1.5 text-sm text-navy-500"><MapPin size={14} className="mt-0.5 shrink-0" />{facility.address || 'Address not listed'} · {distance < 1 ? `${Math.round(distance * 1000)} m` : `${distance.toFixed(1)} km`} straight-line</p>
                      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-amber-800"><AlertTriangle size={13} />Not a Rescue Link Health Partner</p>
                    </div>
                    <Button type="button" onClick={() => onSelect(facility)} variant={selected ? 'secondary' : 'primary'}>
                      {selected ? 'Selected destination' : 'Select destination'}
                    </Button>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </div>
      <div className="relative overflow-hidden rounded-xl border border-navy-100">
        <LocationMap
          value={location}
          onChange={() => undefined}
          selectionEnabled={false}
          facilityMarkers={markers}
          onFacilityMarkerClick={(id) => {
            const result = results.find(({ facility }) => facility.id === id);
            if (result) onSelect(result.facility);
          }}
          heightClass="h-[280px]"
        />
        {loading && <div className="absolute left-3 top-3 rounded-lg bg-white/95 px-3 py-2 text-xs text-navy-700 shadow" role="status"><Loader2 size={14} className="mr-1.5 inline animate-spin" />Refreshing nearby facilities</div>}
      </div>
    </div>
  );
}
