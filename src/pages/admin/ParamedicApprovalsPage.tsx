import { useState, useMemo, useEffect } from 'react';
import { Search, Eye, Check, X } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { reviewApplication, subscribeHospitals, subscribeUsers } from '@/services/adminFirebase';
import type { Hospital, User } from '@/types';
import { Button } from '@/components/ui/primitives/button';
import { Card, CardContent } from '@/components/ui/primitives/card';
import { Input } from '@/components/ui/primitives/input';
import { Textarea } from '@/components/ui/primitives/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/primitives/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/primitives/table';
import { Skeleton } from '@/components/ui/primitives/skeleton';

export function ParamedicApprovalsPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ user: User; action: string } | null>(null);
  const [roleFilter, setRoleFilter] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [error, setError] = useState('');
  const [reviewNotes, setReviewNotes] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => subscribeUsers((items) => { setUsers(items); setLoading(false); }, (e) => { setError(e.message); setLoading(false); }), []);
  useEffect(() => subscribeHospitals(setHospitals, (e) => setError(e.message)), []);

  const paramedics = useMemo(() => {
    let list = users.filter((u) => u.role === 'paramedic' || u.role === 'healthpartner');
    if (search) list = list.filter((p) => p.full_name.toLowerCase().includes(search.toLowerCase()) || p.email.toLowerCase().includes(search.toLowerCase()));
    if (statusFilter) list = list.filter((p) => p.status === statusFilter);
    if (roleFilter) list = list.filter((p) => p.role === roleFilter);
    return list;
  }, [search, statusFilter, roleFilter, users]);

  const handleAction = async (user: User, action: string) => {
    await reviewApplication(user.id, action as 'approve' | 'reject', user.requested_hospital_id, reviewNotes);
    toast('success', `${user.full_name} has been ${action === 'approve' ? 'approved' : 'rejected'}.`);
    setSelectedUser(null); setConfirmAction(null);
  };

  return (
    <div>
      <PageHeader
        title="User Approvals"
        description="Review and manage paramedic and Health Partner applications."
        breadcrumbs={[{ label: 'Super Admin' }, { label: 'User Approvals' }]}
      />

      <Card className="mb-6">
        <CardContent className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem]">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-12" placeholder="Search by name or email..." aria-label="Search by name or email" />
          </div>
          <Select value={statusFilter || 'all'} onValueChange={(value) => setStatusFilter(value === 'all' ? '' : value)}>
            <SelectTrigger aria-label="Filter by status" className="w-full"><SelectValue placeholder="All Statuses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
          <Select value={roleFilter || 'all'} onValueChange={(value) => setRoleFilter(value === 'all' ? '' : value)}>
            <SelectTrigger aria-label="Filter by role" className="w-full"><SelectValue placeholder="All Roles" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="paramedic">Paramedic</SelectItem>
              <SelectItem value="healthpartner">Health Partner</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        {error && users.length > 0 && <p className="border-b border-danger-surface bg-danger-surface p-4 text-sm text-danger" role="alert">Unable to load applications: {error}</p>}
        {loading ? (
          <CardContent className="space-y-4 p-6">
            {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </CardContent>
        ) : error && users.length === 0 ? (
          <ErrorState message={error} onRetry={() => window.location.reload()} />
        ) : paramedics.length === 0 ? (
          <EmptyState title="No applications found." message="Applications matching these filters will appear here." />
        ) : (
          <Table className="min-w-[880px]">
            <TableHeader>
              <TableRow className="bg-secondary hover:bg-secondary">
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Full Name</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Email</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Phone</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Role</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Registered</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</TableHead>
                <TableHead className="h-12 px-4 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paramedics.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="px-4 py-4 font-semibold">{p.full_name}</TableCell>
                  <TableCell className="px-4 py-4">{p.email}</TableCell>
                  <TableCell className="px-4 py-4">{p.phone}</TableCell>
                  <TableCell className="px-4 py-4">{p.role === 'healthpartner' ? 'Health Partner' : 'Paramedic'}</TableCell>
                  <TableCell className="px-4 py-4 text-muted-foreground">{new Date(p.registration_date).toLocaleDateString()}</TableCell>
                  <TableCell className="px-4 py-4">
                    <Badge variant={p.status === 'approved' ? 'success' : p.status === 'pending' ? 'warning' : p.status === 'suspended' ? 'danger' : 'neutral'}>
                      {p.status.charAt(0).toUpperCase() + p.status.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="icon-xs" onClick={() => setSelectedUser(p)} aria-label={`View ${p.full_name}`}><Eye /></Button>
                      {p.status === 'pending' && (
                        <>
                          <Button variant="ghost" size="icon-xs" className="text-success" onClick={() => setConfirmAction({ user: p, action: 'approve' })} aria-label={`Approve ${p.full_name}`}><Check /></Button>
                          <Button variant="ghost" size="icon-xs" className="text-danger" onClick={() => setConfirmAction({ user: p, action: 'reject' })} aria-label={`Reject ${p.full_name}`}><X /></Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      {/* Details Modal */}
      <Modal
        open={!!selectedUser}
        onClose={() => setSelectedUser(null)}
        title={`${selectedUser?.role === 'healthpartner' ? 'Health Partner' : 'Paramedic'} Application Details`}
        footer={
          selectedUser && (
            <>
              {selectedUser.status === 'pending' && (
                <>
                  <Button variant="destructive" onClick={() => setConfirmAction({ user: selectedUser, action: 'reject' })}>Reject</Button>
                  <Button onClick={() => setConfirmAction({ user: selectedUser, action: 'approve' })}>Approve</Button>
                </>
              )}
            </>
          )
        }
      >
        {selectedUser && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 border-b border-border pb-4">
              <div className="flex size-12 items-center justify-center rounded-full text-sm font-semibold text-primary-foreground" style={{ backgroundColor: selectedUser.avatar_color }}>
                {selectedUser.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <p className="text-base font-semibold">{selectedUser.full_name}</p>
                <Badge variant={selectedUser.status === 'approved' ? 'success' : selectedUser.status === 'pending' ? 'warning' : selectedUser.status === 'suspended' ? 'danger' : 'neutral'}>
                  {selectedUser.status.charAt(0).toUpperCase() + selectedUser.status.slice(1)}
                </Badge>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Email</span><span className="text-sm">{selectedUser.email}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Phone</span><span className="text-sm">{selectedUser.phone}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Role</span><span className="text-sm">{selectedUser.role === 'healthpartner' ? 'Health Partner' : 'Paramedic'}</span></div>
              {selectedUser.requested_hospital_id && <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Requested partner</span><span className="text-sm">{hospitals.find((h) => h.id === selectedUser.requested_hospital_id)?.name || selectedUser.requested_hospital_id}</span></div>}
              {selectedUser.application_notes && <div><span className="text-sm text-muted-foreground">Applicant notes</span><p className="mt-2 text-sm">{selectedUser.application_notes}</p></div>}
              <div className="space-y-2"><label className="label" htmlFor="review-notes">Super Admin review notes</label><Textarea id="review-notes" value={reviewNotes} onChange={(e) => setReviewNotes(e.target.value)} maxLength={1000} placeholder="Optional decision context" /></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Professional Registration</span><span className="text-sm">{selectedUser.professional_registration || 'N/A'}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Registration Date</span><span className="text-sm">{new Date(selectedUser.registration_date).toLocaleString()}</span></div>
              {selectedUser.last_login && <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Last Login</span><span className="text-sm">{new Date(selectedUser.last_login).toLocaleString()}</span></div>}
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => { if (confirmAction) await handleAction(confirmAction.user, confirmAction.action); }}
        title={`${confirmAction?.action.charAt(0).toUpperCase()}${confirmAction?.action.slice(1)} Paramedic`}
        message={`Are you sure you want to ${confirmAction?.action} ${confirmAction?.user.full_name}?`}
        confirmLabel={confirmAction ? confirmAction.action.charAt(0).toUpperCase() + confirmAction.action.slice(1) : 'Confirm'}
        variant={confirmAction?.action === 'approve' || confirmAction?.action === 'resume' ? 'primary' : 'danger'}
      />
    </div>
  );
}
