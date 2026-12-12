import { useState, useMemo, useEffect } from 'react';
import { Search, Eye, Ban, RotateCcw, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { revokeUserAccess, manageUser, subscribeActivity, subscribeUsers } from '@/services/adminFirebase';
import { useAuth } from '@/context/AuthContext';
import type { User } from '@/types';
import { Button } from '@/components/ui/primitives/button';
import { Card, CardContent } from '@/components/ui/primitives/card';
import { Input } from '@/components/ui/primitives/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/primitives/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/primitives/table';
import { Skeleton } from '@/components/ui/primitives/skeleton';

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ user: User; action: string } | null>(null);
  const [roleChange, setRoleChange] = useState<{ user: User; oldRole: User['role']; newRole: User['role'] } | null>(null);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<import('@/types').ActivityLog[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => subscribeUsers((items) => { setAllUsers(items); setLoading(false); }, (e) => { setError(e.message); setLoading(false); }), []);
  useEffect(() => subscribeActivity(setLogs, (e) => setError(e.message)), []);

  const users = useMemo(() => {
    let list = allUsers.filter((u) => !u.deleted);
    if (search) list = list.filter((u) => u.full_name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()));
    if (roleFilter) list = list.filter((u) => u.role === roleFilter);
    if (statusFilter) list = list.filter((u) => u.status === statusFilter);
    return list;
  }, [search, roleFilter, statusFilter, allUsers]);

  const handleAction = async (user: User, action: string) => {
    if (user.id === currentUser?.id) throw new Error('You cannot modify your own account.');
    if (action === 'delete') await revokeUserAccess(user.id);
    else await manageUser(user.id, action === 'suspend' ? 'suspend' : 'restore');
    toast('success', `${user.full_name}'s platform access has been ${action === 'suspend' ? 'suspended' : action === 'delete' ? 'revoked' : 'restored'}.`);
    setSelectedUser(null); setConfirmAction(null);
  };

  const roleLabels: Record<string, string> = {
    superadmin: 'Super Admin', healthpartner: 'Health Partner', paramedic: 'Paramedic',
  };

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Manage all user accounts and access across the platform."
        breadcrumbs={[{ label: 'Super Admin' }, { label: 'User Management' }]}
      />

      <Card className="mb-6">
        <CardContent className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem]">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-12" placeholder="Search users..." aria-label="Search users" />
          </div>
          <Select value={roleFilter || 'all'} onValueChange={(value) => setRoleFilter(value === 'all' ? '' : value)}>
            <SelectTrigger aria-label="Filter by role" className="w-full"><SelectValue placeholder="All Roles" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="superadmin">Super Admin</SelectItem>
              <SelectItem value="healthpartner">Health Partner</SelectItem>
              <SelectItem value="paramedic">Paramedic</SelectItem>
            </SelectContent>
          </Select>
          <Select value={statusFilter || 'all'} onValueChange={(value) => setStatusFilter(value === 'all' ? '' : value)}>
            <SelectTrigger aria-label="Filter by status" className="w-full"><SelectValue placeholder="All Statuses" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="approved">Active</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        {error && allUsers.length > 0 && <p className="border-b border-danger-surface bg-danger-surface p-4 text-sm text-danger" role="alert">Unable to load users: {error}</p>}
        {loading ? (
          <CardContent className="space-y-4 p-6">
            {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </CardContent>
        ) : error && allUsers.length === 0 ? (
          <ErrorState message={error} onRetry={() => window.location.reload()} />
        ) : users.length === 0 ? (
          <EmptyState title="No users found." message="Accounts matching these filters will appear here." />
        ) : (
          <Table className="min-w-[880px]">
            <TableHeader>
              <TableRow className="bg-secondary hover:bg-secondary">
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Name</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Email</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Role</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Registered</TableHead>
                <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Last Login</TableHead>
                <TableHead className="h-12 px-4 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="px-4 py-4 font-semibold">{u.full_name}</TableCell>
                  <TableCell className="px-4 py-4">{u.email}</TableCell>
                  <TableCell className="px-4 py-4">{roleLabels[u.role]}</TableCell>
                  <TableCell className="px-4 py-4">
                    <Badge variant={u.status === 'approved' ? 'success' : u.status === 'pending' ? 'warning' : u.status === 'suspended' ? 'danger' : 'neutral'}>
                      {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-4 text-muted-foreground">{new Date(u.registration_date).toLocaleDateString()}</TableCell>
                  <TableCell className="px-4 py-4 text-muted-foreground">{u.last_login ? new Date(u.last_login).toLocaleDateString() : 'Never'}</TableCell>
                  <TableCell className="px-4 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <Button variant="ghost" size="icon-xs" onClick={() => setSelectedUser(u)} aria-label={`View ${u.full_name}`}><Eye /></Button>
                      {u.status === 'approved' && u.id !== currentUser?.id && (
                        <Button variant="ghost" size="icon-xs" className="text-warning" onClick={() => setConfirmAction({ user: u, action: 'suspend' })} aria-label={`Suspend ${u.full_name}`}><Ban /></Button>
                      )}
                      {u.status === 'suspended' && u.id !== currentUser?.id && (
                        <Button variant="ghost" size="icon-xs" className="text-success" onClick={() => setConfirmAction({ user: u, action: 'resume' })} aria-label={`Resume ${u.full_name}`}><RotateCcw /></Button>
                      )}
                      {u.id !== currentUser?.id && <Button variant="ghost" size="icon-xs" className="text-danger" onClick={() => setConfirmAction({ user: u, action: 'delete' })} aria-label={`Revoke access for ${u.full_name}`}><Trash2 /></Button>}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Modal open={!!selectedUser} onClose={() => { setSelectedUser(null); setRoleChange(null); }} title="User Profile">
        {selectedUser && (
          <div className="space-y-6">
            <div className="flex items-center gap-4 border-b border-border pb-4">
              <div className="flex size-12 items-center justify-center rounded-full text-sm font-semibold text-primary-foreground" style={{ backgroundColor: selectedUser.avatar_color }}>
                {selectedUser.full_name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
              </div>
              <div>
                <p className="text-base font-semibold">{selectedUser.full_name}</p>
                <p className="mt-1 text-sm text-muted-foreground">{roleLabels[selectedUser.role]}</p>
              </div>
            </div>
            <div className="space-y-4">
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Email</span><span className="text-sm">{selectedUser.email}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Phone</span><span className="text-sm">{selectedUser.phone}</span></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Status</span><Badge variant={selectedUser.status === 'approved' ? 'success' : 'warning'}>{selectedUser.status}</Badge></div>
              <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Registered</span><span className="text-sm">{new Date(selectedUser.registration_date).toLocaleDateString()}</span></div>
              {selectedUser.last_login && <div className="flex flex-wrap justify-between gap-2"><span className="text-sm text-muted-foreground">Last Login</span><span className="text-sm">{new Date(selectedUser.last_login).toLocaleString()}</span></div>}
              <div className="space-y-2">
                <label className="label" htmlFor="managed-user-role">Change role</label>
                <Select
                  value={roleChange?.user.id === selectedUser.id ? roleChange.newRole : selectedUser.role}
                  onValueChange={(value) => {
                    if (value !== selectedUser.role) {
                      setRoleChange({ user: selectedUser, oldRole: selectedUser.role, newRole: value as User['role'] });
                    }
                  }}
                  disabled={selectedUser.id === currentUser?.id || !!roleChange}
                >
                  <SelectTrigger id="managed-user-role" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paramedic">Paramedic</SelectItem>
                    <SelectItem value="healthpartner">Health Partner</SelectItem>
                    <SelectItem value="superadmin">Super Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="border-t border-border pt-4">
                <p className="mb-3 text-sm font-semibold">Recent activity</p>
                {logs.filter((l) => (l as unknown as { affected_id?: string }).affected_id === selectedUser.id).slice(0, 5).map((l) => <p key={l.id} className="py-2 text-xs text-muted-foreground">{l.action} · {new Date(l.timestamp).toLocaleString()}</p>)}
                {!logs.some((l) => (l as unknown as { affected_id?: string }).affected_id === selectedUser.id) && <p className="text-xs text-muted-foreground">No account activity recorded.</p>}
              </div>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={!!confirmAction}
        onClose={() => setConfirmAction(null)}
        onConfirm={async () => { if (confirmAction) await handleAction(confirmAction.user, confirmAction.action); }}
        title={confirmAction?.action === 'suspend' ? 'Suspend User' : confirmAction?.action === 'delete' ? 'Revoke User Access' : 'Restore User'}
        message={confirmAction?.action === 'delete' ? `Revoke platform access for ${confirmAction?.user.full_name} (${confirmAction?.user.email})? Their Firebase Authentication sign-in remains, but trusted status and Firestore rules will block app access. The user and audit records are retained.` : `Are you sure you want to ${confirmAction?.action} ${confirmAction?.user.full_name}?`}
        confirmLabel={confirmAction?.action === 'suspend' ? 'Suspend' : confirmAction?.action === 'delete' ? 'Revoke Access' : 'Restore'}
        variant={confirmAction?.action === 'restore' ? 'primary' : 'danger'}
      />
      <ConfirmDialog
        open={!!roleChange}
        onClose={() => setRoleChange(null)}
        onConfirm={async () => {
          if (!roleChange) return;
          await manageUser(roleChange.user.id, 'setRole', roleChange.newRole);
          toast('success', 'User role updated.');
          setSelectedUser((current) => current?.id === roleChange.user.id ? { ...current, role: roleChange.newRole } : current);
          setRoleChange(null);
        }}
        title={`Change ${roleChange?.user.full_name}'s role?`}
        message={roleChange ? `${roleChange.user.full_name}: ${roleLabels[roleChange.oldRole]} → ${roleLabels[roleChange.newRole]}. Confirm to save this role change.` : ''}
        confirmLabel="Save role"
        loadingLabel="Saving..."
        variant="primary"
      />
    </div>
  );
}
