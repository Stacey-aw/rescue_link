import { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, Eye, Pencil, Ban, RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { StatusBadge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { LocationMap, type PatientLocation } from '@/components/dispatch/LocationMap';
import { createHealthPartner, manageHealthPartner, subscribeHospitals, subscribeUsers } from '@/services/adminFirebase';
import type { Hospital, HospitalLevel, User } from '@/types';
import { Button } from '@/components/ui/primitives/button';
import { Card, CardContent } from '@/components/ui/primitives/card';
import { Input as ShadcnInput } from '@/components/ui/primitives/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/primitives/select';
import { RadioGroup, RadioGroupItem } from '@/components/ui/primitives/radio-group';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/primitives/table';
import { Skeleton } from '@/components/ui/primitives/skeleton';

export function HealthPartnersPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [levelFilter, setLevelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortKey, setSortKey] = useState('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [confirmDelete, setConfirmDelete] = useState<Hospital | null>(null);
  const [confirmSuspend, setConfirmSuspend] = useState<Hospital | null>(null);
  const [confirmResume, setConfirmResume] = useState<Hospital | null>(null);
  const [partnerRecords, setPartnerRecords] = useState<Hospital[]>([]);
  const [pageError, setPageError] = useState('');
  const [partnersLoading, setPartnersLoading] = useState(true);
  useEffect(() => subscribeHospitals((items) => { setPartnerRecords(items); setPartnersLoading(false); }, (e) => { setPageError(e.message); setPartnersLoading(false); }), []);

  const hospitals = useMemo(() => {
    let list = partnerRecords.filter((h) => !(h as Hospital & { deleted?: boolean }).deleted);
    if (search) list = list.filter((h) => h.name.toLowerCase().includes(search.toLowerCase()));
    if (levelFilter) list = list.filter((h) => h.level === Number(levelFilter));
    if (statusFilter) list = list.filter((h) => h.partner_status === statusFilter);
    list.sort((a, b) => {
      const av = (a as unknown as Record<string, unknown>)[sortKey];
      const bv = (b as unknown as Record<string, unknown>)[sortKey];
      if (typeof av === 'number' && typeof bv === 'number') return sortDir === 'asc' ? av - bv : bv - av;
      return sortDir === 'asc'
        ? String(av).localeCompare(String(bv))
        : String(bv).localeCompare(String(av));
    });
    return list;
  }, [search, levelFilter, statusFilter, sortKey, sortDir, partnerRecords]);

  const handleSort = (key: string) => {
    if (sortKey === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const handleSuspend = async (h: Hospital) => {
    await manageHealthPartner(h.id, 'suspend');
    toast('success', `${h.name} has been suspended.`);
  };

  const handleResume = async (h: Hospital) => {
    await manageHealthPartner(h.id, 'restore');
    toast('success', `${h.name} has been resumed.`);
  };

  const handleDelete = async (h: Hospital) => {
    await manageHealthPartner(h.id, 'delete');
    toast('success', `${h.name} has been archived.`);
  };

  return (
    <div>
      <PageHeader
        title="Health Partners"
        description="Manage registered hospital partners and their operational status."
        breadcrumbs={[{ label: 'Super Admin' }, { label: 'Health Partners' }]}
      />
      {/*
      <Button asChild><Link to="/admin/hospitals/new"><Plus /> Add Health Partner</Link></Button>
      */}
      {pageError && partnerRecords.length > 0 && <p className="mb-6 rounded-xl border border-danger-surface bg-danger-surface p-4 text-sm text-danger" role="alert">Unable to load partners: {pageError}</p>}

      <Card className="mb-6">
        <CardContent className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem]">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <ShadcnInput
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-12"
              placeholder="Search by hospital name..."
              aria-label="Search by hospital name"
            />
          </div>
          <Select value={levelFilter || 'all'} onValueChange={(value) => setLevelFilter(value === 'all' ? '' : value)}>
            <SelectTrigger aria-label="Filter by hospital level" className="w-full"><SelectValue placeholder="All Levels" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Levels</SelectItem>
              {[2, 3, 4, 5, 6].map((level) => <SelectItem key={level} value={String(level)}>Level {level}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter || 'all'} onValueChange={(value) => setStatusFilter(value === 'all' ? '' : value)}>
            <SelectTrigger aria-label="Filter by partner status" className="w-full"><SelectValue placeholder="All Statuses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        {partnersLoading ? (
          <CardContent className="space-y-4 p-6">
            {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </CardContent>
        ) : pageError && partnerRecords.length === 0 ? (
          <ErrorState message={pageError} onRetry={() => window.location.reload()} />
        ) : hospitals.length === 0 ? (
          <>
            <EmptyState
              title={search || levelFilter || statusFilter ? 'No matching Health Partners.' : 'No Health Partners yet.'}
              message={search || levelFilter || statusFilter ? 'Try adjusting your search or filters.' : 'Add a Health Partner to get started.'}
            />
            {/*
            <Button asChild><Link to="/admin/hospitals/new"><Plus /> Add Health Partner</Link></Button>
            */}
          </>
        ) : (
          <Table className="min-w-[960px]">
            <TableHeader>
              <TableRow className="bg-secondary hover:bg-secondary">
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Button variant="ghost" size="xs" onClick={() => handleSort('name')}>Hospital Name</Button></TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Button variant="ghost" size="xs" onClick={() => handleSort('level')}>Level</Button></TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Location</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Button variant="ghost" size="xs" onClick={() => handleSort('max_bed_capacity')}>Max Beds</Button></TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Button variant="ghost" size="xs" onClick={() => handleSort('available_beds')}>Available</Button></TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground"><Button variant="ghost" size="xs" onClick={() => handleSort('registration_date')}>Registered</Button></TableHead>
                <TableHead className="h-12 px-4 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {hospitals.map((h) => (
                <TableRow key={h.id}>
                  <TableCell className="px-4 py-4 font-semibold">{h.name}</TableCell>
                  <TableCell className="px-4 py-4">Level {h.level}</TableCell>
                  <TableCell className="max-w-56 truncate px-4 py-4">{h.location}</TableCell>
                  <TableCell className="px-4 py-4 tabular-nums">{h.max_bed_capacity}</TableCell>
                  <TableCell className="px-4 py-4 tabular-nums">{h.available_beds}</TableCell>
                  <TableCell className="px-4 py-4"><StatusBadge status={h.partner_status} /></TableCell>
                  <TableCell className="px-4 py-4 text-muted-foreground">{new Date(h.registration_date).toLocaleDateString()}</TableCell>
                  <TableCell className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="icon-xs" onClick={() => navigate(`/admin/hospitals/${h.id}`)} aria-label={`View ${h.name}`}><Eye /></Button>
                      <Button variant="ghost" size="icon-xs" onClick={() => navigate(`/admin/hospitals/${h.id}/edit`)} aria-label={`Edit ${h.name}`}><Pencil /></Button>
                      {h.partner_status === 'active' ? (
                        <Button variant="ghost" size="icon-xs" className="text-warning" onClick={() => setConfirmSuspend(h)} aria-label={`Suspend ${h.name}`}><Ban /></Button>
                      ) : (
                        <Button variant="ghost" size="icon-xs" className="text-success" onClick={() => setConfirmResume(h)} aria-label={`Resume ${h.name}`}><RotateCcw /></Button>
                      )}
                      <Button variant="ghost" size="icon-xs" className="text-danger" onClick={() => setConfirmDelete(h)} aria-label={`Archive ${h.name}`}><Trash2 /></Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <ConfirmDialog
        open={!!confirmSuspend}
        onClose={() => setConfirmSuspend(null)}
        onConfirm={async () => { if (confirmSuspend) await handleSuspend(confirmSuspend); }}
        title="Suspend Health Partner"
        message={`Are you sure you want to suspend ${confirmSuspend?.name}? The hospital will lose access to the platform.`}
        confirmLabel="Suspend"
      />
      <ConfirmDialog
        open={!!confirmResume}
        onClose={() => setConfirmResume(null)}
        onConfirm={async () => { if (confirmResume) await handleResume(confirmResume); }}
        title="Resume Health Partner"
        message={`Are you sure you want to resume ${confirmResume?.name}? The hospital will regain platform access.`}
        confirmLabel="Resume"
        variant="primary"
      />
      <ConfirmDialog
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        onConfirm={async () => { if (confirmDelete) await handleDelete(confirmDelete); }}
        title="Delete Health Partner"
        message={`Archive ${confirmDelete?.name}? Its history will remain preserved, while its administrator access is suspended.`}
        confirmLabel="Archive"
      />
    </div>
  );
}

export function AddHealthPartnerPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: '',
    level: '4' as string,
    max_bed_capacity: '',
    admin_mode: 'existing' as 'existing' | 'invite',
    admin_id: '', admin_name: '', admin_email: '', admin_phone: '',
  });
  const [location, setLocation] = useState<PatientLocation | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [createdPartnerName, setCreatedPartnerName] = useState('');
  const [eligibleAdmins, setEligibleAdmins] = useState<User[]>([]);
  const [loadError, setLoadError] = useState('');
  useEffect(() => subscribeUsers((users) => setEligibleAdmins(users.filter((u) => u.role === 'healthpartner' && u.status === 'approved' && !u.hospital_id)), (e) => setLoadError(e.message)), []);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = 'Hospital name is required';
    if (form.admin_mode === 'existing' && !form.admin_id) e.admin_id = 'Select an approved, unassigned Health Partner administrator.';
    if (form.admin_mode === 'invite' && !form.admin_name.trim()) e.admin_name = 'Administrator name is required.';
    if (form.admin_mode === 'invite' && !form.admin_email.trim()) e.admin_email = 'Administrator email is required.';
    if (form.admin_mode === 'invite' && !form.admin_phone.trim()) e.admin_phone = 'Administrator phone is required.';
    if (!form.level) e.level = 'Hospital level is required';
    if (!location || !Number.isFinite(location.latitude) || !Number.isFinite(location.longitude)) e.location = 'Search for and select a location, or place a pin on the map.';
    const cap = parseInt(form.max_bed_capacity);
    if (isNaN(cap) || cap <= 0) e.max_bed_capacity = 'Must be a positive number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate() || !location) return;
    try {
    const result = await createHealthPartner({
      name: form.name,
      level: Number(form.level) as HospitalLevel,
      latitude: location.latitude,
      longitude: location.longitude,
      location: location.address || `Pinned location (${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)})`,
      max_bed_capacity: parseInt(form.max_bed_capacity),
      ...(form.admin_mode === 'existing' ? { adminUid: form.admin_id } : { adminName: form.admin_name, adminEmail: form.admin_email, adminPhone: form.admin_phone }),
    });
    toast('success', `${form.name} has been registered as a health partner.`);
    if (result.data.invitationEmail) { setInviteEmail(result.data.invitationEmail); setCreatedPartnerName(form.name); }
    else navigate('/admin/hospitals');
    } catch (error) { toast('error', error instanceof Error ? error.message : 'Unable to register partner.'); }
  };

  if (inviteEmail) return <div><PageHeader title="Health Partner Created" breadcrumbs={[{ label: 'Super Admin' }, { label: 'Health Partners', href: '/admin/hospitals' }, { label: createdPartnerName }]} /><Card className="gap-6 p-6"><h2 className="text-lg font-semibold">Administrator invitation recorded</h2><p className="text-sm leading-5 text-muted-foreground">The partner is ready for the invited administrator to register with email and password. No password or reset link is created in the browser.</p><p className="rounded-xl bg-secondary p-4 text-sm font-medium">{inviteEmail}</p><p className="text-sm leading-5 text-warning">Ask this person to choose Health Partner during registration and select {createdPartnerName}. Their account will remain pending until you approve it.</p><Button onClick={() => navigate('/admin/hospitals')}>Back to Health Partners</Button></Card></div>;

  return (
    <div>
      <PageHeader
        title="Add Health Partner"
        description="Register a new hospital as a health partner on the platform."
        breadcrumbs={[{ label: 'Super Admin' }, { label: 'Health Partners', href: '/admin/hospitals' }, { label: 'Add New' }]}
      />
      <Card>
        <form onSubmit={handleSubmit} className="space-y-6 p-6">
          <Input label="Hospital Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} placeholder="e.g. Kenyatta National Hospital" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="label" htmlFor="hospital-level">Hospital Level</label>
              <Select value={form.level} onValueChange={(value) => setForm({ ...form, level: value })}>
                <SelectTrigger id="hospital-level" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{[2, 3, 4, 5, 6].map((level) => <SelectItem key={level} value={String(level)}>Level {level}</SelectItem>)}</SelectContent>
              </Select>
              {errors.level && <p className="text-xs text-danger" role="alert">{errors.level}</p>}
            </div>
            <Input label="Maximum Bed Capacity" type="number" value={form.max_bed_capacity} onChange={(e) => setForm({ ...form, max_bed_capacity: e.target.value })} error={errors.max_bed_capacity} placeholder="e.g. 200" />
          </div>
          <div>
            <label className="label">Health Partner location <span className="text-danger">*</span></label>
            <LocationMap
              value={location}
              onChange={setLocation}
              heightClass="h-64"
              selectionLabel="Health Partner location"
              selectionHint="Search for the hospital, select a result, then tap the map or drag the pin to adjust its exact location."
              showMapErrors
              showGeocoderAttribution
            />
            {errors.location && <p className="mt-2 text-xs text-danger" role="alert">{errors.location}</p>}
            {location && <p className="mt-3 text-xs text-muted-foreground">Selected location: <span className="font-medium text-foreground">{location.address || 'Map pin selected'}</span> · {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}</p>}
          </div>
          <div className="space-y-4 border-t border-border pt-6">
            <p className="text-sm font-semibold">Health Partner Administrator <span className="text-danger">*</span></p>
            <RadioGroup
              value={form.admin_mode}
              onValueChange={(value) => setForm({ ...form, admin_mode: value as 'existing' | 'invite' })}
              className="grid gap-3 sm:grid-cols-2"
            >
              <label htmlFor="admin-mode-existing" className="flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-4">
                <RadioGroupItem id="admin-mode-existing" value="existing" />
                <span className="text-sm font-medium">Select approved account</span>
              </label>
              <label htmlFor="admin-mode-invite" className="flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border border-border bg-background px-4 py-4">
                <RadioGroupItem id="admin-mode-invite" value="invite" />
                <span className="text-sm font-medium">Invite new administrator</span>
              </label>
            </RadioGroup>
            {form.admin_mode === 'existing' ? (
              <div className="space-y-2">
                <label className="label" htmlFor="admin-account">Approved, unassigned Health Partner account</label>
                <Select value={form.admin_id || 'none'} onValueChange={(value) => setForm({ ...form, admin_id: value === 'none' ? '' : value })}>
                  <SelectTrigger id="admin-account" className="w-full"><SelectValue placeholder="Select an administrator" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Select an administrator</SelectItem>
                    {eligibleAdmins.map((person) => <SelectItem key={person.id} value={person.id}>{person.full_name} · {person.email}</SelectItem>)}
                  </SelectContent>
                </Select>
                {errors.admin_id && <p className="text-xs text-danger" role="alert">{errors.admin_id}</p>}
              </div>
            ) : (
              <div className="space-y-4">
                <Input label="Administrator name" value={form.admin_name} onChange={(e) => setForm({ ...form, admin_name: e.target.value })} error={errors.admin_name} />
                <Input label="Administrator email" type="email" value={form.admin_email} onChange={(e) => setForm({ ...form, admin_email: e.target.value })} error={errors.admin_email} />
                <Input label="Administrator phone" value={form.admin_phone} onChange={(e) => setForm({ ...form, admin_phone: e.target.value })} error={errors.admin_phone} />
                <p className="text-xs leading-4 text-muted-foreground">An invitation will be recorded for this email. The person must create their own password during registration, then wait for Super Admin approval.</p>
              </div>
            )}
            {loadError && <p className="text-sm text-danger" role="alert">Unable to load users: {loadError}</p>}
          </div>
          <div className="flex items-center justify-end gap-3 pt-4">
            <Button variant="secondary" onClick={() => navigate('/admin/hospitals')}>Cancel</Button>
            <Button type="submit"><Plus size={16} /> Register Health Partner</Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
