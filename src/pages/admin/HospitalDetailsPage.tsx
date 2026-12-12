import { useState, useEffect, type ReactNode } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Building2, BedDouble, Stethoscope, Activity, Pencil, Users, UserPlus, UserMinus } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Badge, StatusBadge } from '@/components/ui/Badge';
import { subscribeActivity, subscribeHospitals, subscribeUsers, updateHealthPartner, updateHospitalAdministrator } from '@/services/adminFirebase';
import type { ActivityLog, Hospital, User } from '@/types';
import { useToast } from '@/components/ui/Toast';
import { LocationMap, type PatientLocation } from '@/components/dispatch/LocationMap';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Button } from '@/components/ui/primitives/button';
import {
  Card, CardContent, CardHeader, CardTitle,
} from '@/components/ui/primitives/card';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/primitives/select';
import { Input } from '@/components/ui/primitives/input';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/primitives/table';
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/primitives/tabs';
import { Skeleton } from '@/components/ui/primitives/skeleton';

type Tab = 'overview' | 'services' | 'beds' | 'activity';

export function HospitalDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('overview');
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loadError, setLoadError] = useState('');
  const [hospitalLoaded, setHospitalLoaded] = useState(false);
  useEffect(() => subscribeHospitals((items) => { setHospitals(items); setHospitalLoaded(true); }, (e) => { setLoadError(e.message); setHospitalLoaded(true); }), []);
  useEffect(() => subscribeActivity(setLogs, (e) => setLoadError(e.message)), []);
  const hospital = hospitals.find((h) => h.id === id);

  if (!hospital) {
    return (
      <div>
        <PageHeader title={loadError ? 'Unable to Load Health Partner' : hospitalLoaded ? 'Health Partner Not Found' : 'Loading Health Partner'} breadcrumbs={[{ label: 'Super Admin' }, { label: 'Health Partners', href: '/admin/hospitals' }]} />
        <Card>
          {!hospitalLoaded && !loadError ? (
            <CardContent className="space-y-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
          ) : (
            <ErrorState
              title={loadError ? 'Something went wrong.' : 'Health Partner not found.'}
              description={loadError ? "We couldn't load this. Try again." : 'This Health Partner does not exist or is unavailable.'}
              message={loadError}
              onRetry={() => window.location.reload()}
            />
          )}
        </Card>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <Building2 size={16} /> },
    { id: 'services', label: 'Services', icon: <Stethoscope size={16} /> },
    { id: 'beds', label: 'Bed Availability', icon: <BedDouble size={16} /> },
    { id: 'activity', label: 'Activity', icon: <Activity size={16} /> },
  ];

  const utilization = hospital.max_bed_capacity ? Math.round(((hospital.max_bed_capacity - hospital.available_beds) / hospital.max_bed_capacity) * 100) : 0;
  const hasCoordinates = Number.isFinite(hospital.latitude) && Number.isFinite(hospital.longitude);

  return (
    <div>
      <PageHeader
        title={hospital.name}
        description={`Level ${hospital.level} · ${hospital.location}`}
        breadcrumbs={[{ label: 'Super Admin' }, { label: 'Health Partners', href: '/admin/hospitals' }, { label: hospital.name }]}
        actions={
          <>
            <Badge variant={hospital.partner_status === 'active' ? 'success' : 'danger'}>{hospital.partner_status === 'active' ? 'Active' : 'Suspended'}</Badge>
            <Button variant="outline" onClick={() => navigate(`/admin/hospitals/${hospital.id}/edit`)}><Pencil /> Edit</Button>
          </>
        }
      />

      <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
        <TabsList className="mb-6 h-auto w-full justify-start gap-2 overflow-x-auto rounded-none border-b border-border bg-transparent p-0">
          {tabs.map((item) => (
            <TabsTrigger
              key={item.id}
              value={item.id}
              className="h-12 gap-2 rounded-t-xl rounded-b-none border border-transparent px-4 data-[state=active]:border-border data-[state=active]:border-b-background data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-none"
            >
              {item.icon} {item.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader><CardTitle>Hospital Information</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Hospital Name</span><span className="text-sm font-medium">{hospital.name}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Level</span><span className="text-sm font-medium">Level {hospital.level}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Location</span><span className="text-sm font-medium">{hospital.location}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Coordinates</span><span className="text-sm font-mono">{hasCoordinates ? `${hospital.latitude.toFixed(4)}, ${hospital.longitude.toFixed(4)}` : 'Unavailable'}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Max Bed Capacity</span><span className="text-sm font-medium">{hospital.max_bed_capacity}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Available Beds</span><span className="text-sm font-medium">{hospital.available_beds}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Partner Status</span><StatusBadge status={hospital.partner_status} /></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Registration Date</span><span className="text-sm">{new Date(hospital.registration_date).toLocaleDateString()}</span></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Location Preview</CardTitle></CardHeader>
            <CardContent>
              {hasCoordinates
                ? <LocationMap value={{ latitude: hospital.latitude, longitude: hospital.longitude, address: hospital.location, accuracy: 'high' }} onChange={() => undefined} selectionEnabled={false} selectionLabel="Hospital location" heightClass="h-64" showMapErrors />
                : <p className="rounded-xl border border-warning-surface bg-warning-surface p-4 text-sm text-warning">Hospital coordinates are unavailable, so its map cannot be shown.</p>}
            </CardContent>
          </Card>
        </div>
        </TabsContent>

        <TabsContent value="services">
        <Card>
          <CardHeader><CardTitle>Services ({hospital.services?.length || 0})</CardTitle></CardHeader>
          {(hospital.services || []).length === 0 ? <EmptyState title="No services listed." message="Services registered for this Health Partner will appear here." /> : (
            <Table className="min-w-[640px]">
              <TableHeader><TableRow className="bg-secondary hover:bg-secondary">
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Service</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Description</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Last Updated</TableHead>
              </TableRow></TableHeader>
              <TableBody>
                {(hospital.services || []).map((service) => (
                  <TableRow key={service.id}>
                    <TableCell className="px-4 py-4 font-semibold">{service.name}</TableCell>
                    <TableCell className="px-4 py-4">{service.description}</TableCell>
                    <TableCell className="px-4 py-4"><StatusBadge status={service.status} /></TableCell>
                    <TableCell className="px-4 py-4 text-muted-foreground">{new Date(service.last_updated).toLocaleDateString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
        </TabsContent>

        <TabsContent value="beds">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Maximum Capacity</p><p className="mt-2 text-[length:var(--type-h2-size)] font-bold leading-[var(--type-h2-line)] tabular-nums">{hospital.max_bed_capacity}</p></CardContent></Card>
          <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Available Beds</p><p className="mt-2 text-[length:var(--type-h2-size)] font-bold leading-[var(--type-h2-line)] text-success tabular-nums">{hospital.available_beds}</p></CardContent></Card>
          <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Utilization</p><p className="mt-2 text-[length:var(--type-h2-size)] font-bold leading-[var(--type-h2-line)] tabular-nums">{utilization}%</p><div className="mt-4 h-2 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={utilization} aria-valuemin={0} aria-valuemax={100} aria-label="Bed utilization"><div className="h-full rounded-full bg-accent" style={{ width: `${utilization}%` }} /></div></CardContent></Card>
        </div>
        </TabsContent>

        <TabsContent value="activity">
        <Card>
          <CardHeader><CardTitle>Activity History</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {logs.filter((entry) => entry.affected_id === hospital.id).length === 0 ? (
              <EmptyState title="No activity recorded." message="Updates for this Health Partner will appear here." />
            ) : (
              <div className="space-y-4">
              {logs.filter((a) => a.affected_id === hospital.id).slice(0, 10).map((a) => (
                <div key={a.id} className="flex items-start gap-4 rounded-xl bg-secondary p-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background">
                    <Activity className="size-4 text-muted-foreground" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{a.action}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{a.description}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{a.user} · {new Date(a.timestamp).toLocaleString()}</p>
                  </div>
                </div>
              ))}
              </div>
            )}
          </CardContent>
        </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function EditHospitalPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loadError, setLoadError] = useState('');
  const [hospitalsLoading, setHospitalsLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [usersLoading, setUsersLoading] = useState(true);
  const [userLoadError, setUserLoadError] = useState('');
  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [associationAction, setAssociationAction] = useState<'save' | 'remove' | null>(null);
  useEffect(() => subscribeHospitals((items) => { setHospitals(items); setHospitalsLoading(false); }, (e) => { setLoadError(e.message); setHospitalsLoading(false); }), []);
  useEffect(() => subscribeUsers((items) => { setUsers(items); setUsersLoading(false); }, (e) => { setUserLoadError(e.message); setUsersLoading(false); }), []);
  const hospital = hospitals.find((h) => h.id === id);
  const hospitalName = hospital?.name;
  const hospitalLevel = hospital?.level;
  const hospitalLatitude = hospital?.latitude;
  const hospitalLongitude = hospital?.longitude;
  const hospitalLocation = hospital?.location;
  const hospitalCapacity = hospital?.max_bed_capacity;
  const [form, setForm] = useState({ name: '', level: '4', location: '', max_bed_capacity: '' });
  const [mapLocation, setMapLocation] = useState<PatientLocation | null>(null);
  useEffect(() => {
    if (hospitalName !== undefined && hospitalLevel !== undefined && hospitalLatitude !== undefined && hospitalLongitude !== undefined && hospitalLocation !== undefined && hospitalCapacity !== undefined) {
      setForm({ name: hospitalName, level: String(hospitalLevel), location: hospitalLocation, max_bed_capacity: String(hospitalCapacity) });
      setMapLocation({ latitude: hospitalLatitude, longitude: hospitalLongitude, address: hospitalLocation, accuracy: 'high' });
    }
  }, [hospitalName, hospitalLevel, hospitalLatitude, hospitalLongitude, hospitalLocation, hospitalCapacity]);
  useEffect(() => setSelectedAdminId(hospital?.admin_id || ''), [hospital?.admin_id]);

  if (!hospital) {
    return (
      <div>
        <PageHeader title="Health Partner" />
        <Card>
          {hospitalsLoading ? (
            <CardContent className="space-y-4">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-2/3" />
            </CardContent>
          ) : (
            <ErrorState
              title={loadError ? 'Something went wrong.' : 'Health Partner not found.'}
              description={loadError ? "We couldn't load this. Try again." : 'This Health Partner does not exist or is unavailable.'}
              message={loadError}
              onRetry={() => window.location.reload()}
            />
          )}
        </Card>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapLocation || !Number.isFinite(mapLocation.latitude) || !Number.isFinite(mapLocation.longitude)) {
      toast('error', 'Select the hospital location on the map before saving.');
      return;
    }
    setSaving(true);
    try {
      await updateHealthPartner(hospital.id, { name: form.name, level: Number(form.level), latitude: mapLocation.latitude, longitude: mapLocation.longitude, location: form.location, max_bed_capacity: parseInt(form.max_bed_capacity) });
      toast('success', 'Health Partner details updated.');
      navigate(`/admin/hospitals/${hospital.id}`);
    } catch (e) { toast('error', e instanceof Error ? e.message : 'Unable to save Health Partner details.'); }
    finally { setSaving(false); }
  };

  const currentAdmin = users.find((user) => user.id === hospital.admin_id);
  const eligibleAdmins = users.filter((user) => user.role === 'healthpartner' && ['approved', 'suspended'].includes(user.status) && !user.deleted && (!user.hospital_id || user.hospital_id === hospital.id));
  const confirmAssociationChange = async () => {
    const nextId = associationAction === 'remove' ? null : selectedAdminId || null;
    await updateHospitalAdministrator(hospital.id, nextId);
    toast('success', nextId ? 'Health Partner administrator association updated.' : 'Health Partner administrator association removed.');
  };

  return (
    <div>
      <PageHeader
        title="Edit Hospital"
        description={hospital.name}
        breadcrumbs={[{ label: 'Super Admin' }, { label: 'Health Partners', href: '/admin/hospitals' }, { label: hospital.name, href: `/admin/hospitals/${hospital.id}` }, { label: 'Edit' }]}
        actions={<Button variant="outline" asChild><a href="#hospital-users"><Users /> Manage Users</a></Button>}
      />
      <Card>
        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2"><label className="label" htmlFor="edit-hospital-name">Hospital Name</label><Input id="edit-hospital-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-2">
              <label className="label" htmlFor="edit-hospital-level">Hospital Level</label>
              <Select value={form.level} onValueChange={(value) => setForm({ ...form, level: value })}>
                <SelectTrigger id="edit-hospital-level" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{[2, 3, 4, 5, 6].map((level) => <SelectItem key={level} value={String(level)}>Level {level}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <label className="label">Hospital location</label>
            <LocationMap
              value={mapLocation}
              onChange={(point) => {
                setMapLocation(point);
                setForm((current) => ({ ...current, location: point.address || `Pinned location (${point.latitude.toFixed(5)}, ${point.longitude.toFixed(5)})` }));
              }}
              selectionLabel="Hospital location"
              selectionHint="Search for the hospital, select a result, then tap the map or drag the pin to adjust its location."
              heightClass="h-64"
              showMapErrors
              showGeocoderAttribution
            />
            <div className="mt-4 space-y-2"><label className="label" htmlFor="hospital-location-address">Location description</label><Input id="hospital-location-address" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          </div>
          <div className="space-y-2"><label className="label" htmlFor="edit-bed-capacity">Maximum Bed Capacity</label><Input id="edit-bed-capacity" type="number" value={form.max_bed_capacity} onChange={(e) => setForm({ ...form, max_bed_capacity: e.target.value })} /></div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => navigate(`/admin/hospitals/${hospital.id}`)}>Cancel</Button>
            <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save Changes'}</Button>
          </div>
        </form>
      </Card>

      <div id="hospital-users" className="mt-8 scroll-mt-6"><Card>
        <CardHeader><CardTitle>Associated Health Partner User</CardTitle></CardHeader>
        <CardContent className="space-y-6">
          <p className="text-sm leading-5 text-muted-foreground">Assign one approved Health Partner account to administer this hospital. A user can only be associated with one hospital.</p>
          {currentAdmin ? <div className="rounded-xl bg-secondary p-4"><p className="text-sm font-semibold">{currentAdmin.full_name}</p><p className="mt-2 text-xs text-muted-foreground">{currentAdmin.email} · {currentAdmin.status}</p></div> : <p className="rounded-xl border border-warning-surface bg-warning-surface p-4 text-sm text-warning">No administrator is currently associated.</p>}
          {usersLoading && <div className="space-y-3"><Skeleton className="h-4 w-48" /><Skeleton className="h-12 w-full" /></div>}
          {userLoadError && <ErrorState message={userLoadError} onRetry={() => window.location.reload()} />}
          <div>
            <label className="label" htmlFor="hospital-admin-user">Choose an existing Health Partner user</label>
            <Select value={selectedAdminId || 'none'} onValueChange={(value) => setSelectedAdminId(value === 'none' ? '' : value)}>
              <SelectTrigger id="hospital-admin-user" className="w-full" disabled={usersLoading || !!userLoadError || hospital.partner_status === 'suspended'}>
                <SelectValue placeholder="Select a user" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Select a user</SelectItem>
                {eligibleAdmins.map((user) => <SelectItem key={user.id} value={user.id}>{user.full_name} · {user.email} · {user.status}</SelectItem>)}
              </SelectContent>
            </Select>
            {hospital.partner_status === 'suspended' && <p className="mt-2 text-xs text-warning">Resume this Health Partner before assigning a user.</p>}
          </div>
          <p className="text-xs leading-4 text-muted-foreground">Changing or removing an approved user suspends their access until they are assigned again and restored by a Super Admin. Suspended users remain suspended when assigned.</p>
          <div className="flex flex-wrap justify-end gap-3">
            {hospital.admin_id && <Button type="button" variant="outline" className="text-danger" onClick={() => { setSelectedAdminId(''); setAssociationAction('remove'); }}><UserMinus /> Remove association</Button>}
            <Button type="button" disabled={usersLoading || !!userLoadError || hospital.partner_status === 'suspended' || !selectedAdminId || selectedAdminId === (hospital.admin_id || '')} onClick={() => setAssociationAction('save')}><UserPlus /> Save association</Button>
          </div>
        </CardContent>
      </Card></div>
      <ConfirmDialog
        open={!!associationAction}
        onClose={() => { setAssociationAction(null); setSelectedAdminId(hospital.admin_id || ''); }}
        onConfirm={confirmAssociationChange}
        title={associationAction === 'remove' ? 'Remove Hospital User' : 'Save Hospital User Association'}
        message={associationAction === 'remove' ? 'Remove the current user from this hospital? An approved account will be suspended so it cannot retain access without an association.' : 'Change this hospital’s associated user? If the current administrator is approved, that account will be suspended until reassigned.'}
        confirmLabel={associationAction === 'remove' ? 'Remove Association' : 'Save Association'}
        variant={associationAction === 'save' ? 'primary' : 'danger'}
      />
    </div>
  );
}
