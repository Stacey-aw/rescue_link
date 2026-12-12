import { useState, useMemo, useEffect } from 'react';
import { Search, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState, ErrorState } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { deleteActivityLogs, markAdminActivityRead, subscribeActivity } from '@/services/adminFirebase';
import type { ActivityLog } from '@/types';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { Button } from '@/components/ui/primitives/button';
import { Card, CardContent } from '@/components/ui/primitives/card';
import { Checkbox } from '@/components/ui/primitives/checkbox';
import { Input } from '@/components/ui/primitives/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/primitives/select';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/primitives/table';
import { Skeleton } from '@/components/ui/primitives/skeleton';

type ActivityDeletion = { scope: 'selected' | 'all'; ids: string[] };
const isDeletionAudit = (log: ActivityLog) => log.action === 'Activity Logs Deleted';

export function ActivityLogsPage() {
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [allLogs, setLogs] = useState<ActivityLog[]>([]);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deletion, setDeletion] = useState<ActivityDeletion | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [activityReadMarked, setActivityReadMarked] = useState(false);
  useEffect(() => subscribeActivity((items) => { setLogs(items); setError(''); setLoading(false); }, (e) => { setError(e.message); setLoading(false); }), []);
  useEffect(() => {
    if (loading || error || activityReadMarked) return;
    setActivityReadMarked(true);
    void markAdminActivityRead().catch((cause) => {
      toast('error', cause instanceof Error ? cause.message : 'Activity notifications could not be marked as read.');
    });
  }, [loading, error, activityReadMarked, toast]);
  useEffect(() => {
    setSelectedIds((current) => new Set([...current].filter((id) => allLogs.some((log) => log.id === id && !isDeletionAudit(log)))));
  }, [allLogs]);

  const logs = useMemo(() => {
    let list = allLogs;
    if (search) list = list.filter((l) => l.action.toLowerCase().includes(search.toLowerCase()) || l.description.toLowerCase().includes(search.toLowerCase()) || l.user.toLowerCase().includes(search.toLowerCase()));
    if (statusFilter) list = list.filter((l) => l.status === statusFilter);
    if (roleFilter) list = list.filter((l) => l.role === roleFilter);
    return list;
  }, [search, statusFilter, roleFilter, allLogs]);

  const roleLabels: Record<string, string> = { superadmin: 'Super Admin', healthpartner: 'Health Partner', paramedic: 'Paramedic' };
  const deletableLogs = logs.filter((log) => !isDeletionAudit(log));
  const selectedLogs = allLogs.filter((log) => selectedIds.has(log.id) && !isDeletionAudit(log));
  const selectedVisibleCount = deletableLogs.filter((log) => selectedIds.has(log.id)).length;
  const deletionIds = deletion?.ids.filter((id) => allLogs.some((log) => log.id === id && !isDeletionAudit(log))) || [];
  const allVisibleSelected = deletableLogs.length > 0 && deletableLogs.every((log) => selectedIds.has(log.id));
  const someVisibleSelected = selectedVisibleCount > 0;

  const toggleLog = (id: string, checked: boolean | 'indeterminate') => {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked === true) next.add(id);
      else next.delete(id);
      return next;
    });
  };
  const toggleVisibleLogs = (checked: boolean | 'indeterminate') => {
    setSelectedIds((current) => {
      const next = new Set(current);
      deletableLogs.forEach((log) => {
        if (checked === true) next.add(log.id);
        else next.delete(log.id);
      });
      return next;
    });
  };

  return (
    <div>
      <PageHeader
        title="System Activity Logs"
        description="Platform-wide audit trail of all user actions and system events."
        breadcrumbs={[{ label: 'Super Admin' }, { label: 'Activity Logs' }]}
      />

      <Card className="mb-6">
        <CardContent className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_12rem]">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input type="text" value={search} onChange={(e) => setSearch(e.target.value)} className="pl-12" placeholder="Search activity..." aria-label="Search activity" />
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
            <SelectTrigger aria-label="Filter by type" className="w-full"><SelectValue placeholder="All Types" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="success">Success</SelectItem>
              <SelectItem value="warning">Warning</SelectItem>
              <SelectItem value="error">Error</SelectItem>
              <SelectItem value="info">Info</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <Card>
        {error && allLogs.length > 0 && <p className="border-b border-danger-surface bg-danger-surface p-4 text-sm text-danger" role="alert">Unable to load audit logs: {error}</p>}
        {loading ? (
          <CardContent className="space-y-4 p-6">
            {Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
          </CardContent>
        ) : error && allLogs.length === 0 ? (
          <ErrorState message={error} />
        ) : logs.length === 0 ? (
          <EmptyState title="No activity found." message="Matching platform events will appear here." />
        ) : (
          <>
            <div className="flex flex-col gap-4 border-b border-border p-6 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-muted-foreground">
                {selectedLogs.length} selected · {deletableLogs.length} matching logs
              </p>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  className="text-danger"
                  disabled={selectedLogs.length === 0}
                  onClick={() => setDeletion({ scope: 'selected', ids: selectedLogs.map((log) => log.id) })}
                >
                  <Trash2 /> Delete selected
                </Button>
                <Button
                  variant="destructive"
                  disabled={deletableLogs.length === 0}
                  onClick={() => setDeletion({ scope: 'all', ids: deletableLogs.map((log) => log.id) })}
                >
                  <Trash2 /> Delete all
                </Button>
              </div>
            </div>
            <Table className="min-w-[960px]">
              <TableHeader>
                <TableRow className="bg-secondary hover:bg-secondary">
                  <TableHead className="w-12 px-4">
                    <Checkbox
                      checked={allVisibleSelected ? true : someVisibleSelected ? 'indeterminate' : false}
                      disabled={deletableLogs.length === 0}
                      onCheckedChange={toggleVisibleLogs}
                      aria-label="Select all matching activity logs"
                    />
                  </TableHead>
                  <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">User</TableHead>
                  <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Role</TableHead>
                  <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Action</TableHead>
                  <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Description</TableHead>
                  <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Timestamp</TableHead>
                  <TableHead className="h-12 px-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="px-4 py-4">
                      <Checkbox
                        checked={selectedIds.has(l.id)}
                        disabled={isDeletionAudit(l)}
                        onCheckedChange={(checked) => toggleLog(l.id, checked)}
                        aria-label={`Select activity log ${l.action}`}
                      />
                    </TableCell>
                    <TableCell className="px-4 py-4 font-semibold">{l.user || 'Unknown user'}</TableCell>
                    <TableCell className="px-4 py-4">{roleLabels[l.role]}</TableCell>
                    <TableCell className="px-4 py-4 font-medium">{l.action}</TableCell>
                    <TableCell className="max-w-sm px-4 py-4 text-muted-foreground">{l.description}{l.affected_id && <span className="mt-1 block text-xs">Record: {l.affected_id}</span>}</TableCell>
                    <TableCell className="px-4 py-4 text-muted-foreground">{new Date(l.timestamp).toLocaleString()}</TableCell>
                    <TableCell className="px-4 py-4">
                      <Badge variant={l.status === 'success' ? 'success' : l.status === 'warning' ? 'warning' : l.status === 'error' ? 'danger' : 'info'}>
                        {l.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}
      </Card>
      <ConfirmDialog
        open={!!deletion && deletionIds.length > 0}
        onClose={() => setDeletion(null)}
        onConfirm={async () => {
          if (!deletion) return;
          const count = await deleteActivityLogs(deletionIds, deletion.scope);
          toast('success', `${count} activity log ${count === 1 ? 'entry' : 'entries'} deleted.`);
          setSelectedIds(new Set());
          setDeletion(null);
        }}
        title={deletion?.scope === 'all' ? 'Delete all matching activity logs?' : 'Delete selected activity logs?'}
        message={deletion?.scope === 'all'
          ? `Delete all ${deletionIds.length} deletable entries currently matching the selected filters? Protected deletion-audit entries are excluded. This creates a protected activity entry.`
          : `Delete ${deletionIds.length} selected activity log entries? Protected deletion-audit entries cannot be selected. This creates a protected activity entry.`}
        confirmLabel="Delete entries"
        loadingLabel="Deleting..."
      />
    </div>
  );
}

