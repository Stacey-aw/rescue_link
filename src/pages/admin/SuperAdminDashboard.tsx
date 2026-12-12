import { useMemo, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Clock, Plus, ShieldAlert, Siren, TrendingUp, UserCheck, Users,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { KPICard, EmptyState } from '@/components/ui/Feedback';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/primitives/button';
import {
  Alert, AlertDescription,
} from '@/components/ui/primitives/alert';
import {
  Card, CardContent, CardHeader, CardTitle,
} from '@/components/ui/primitives/card';
import { Skeleton } from '@/components/ui/primitives/skeleton';
import { subscribeActivity, subscribeCases, subscribeHospitals, subscribeUsers } from '@/services/adminFirebase';
import type { ActivityLog, Hospital, User } from '@/types';

export function SuperAdminDashboard() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [cases, setCases] = useState<{ id: string; status: string }[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [loadError, setLoadError] = useState('');
  const [dashboardLoading, setDashboardLoading] = useState(true);
  useEffect(() => {
    const onError = (error: Error) => setLoadError(error.message);
    const onLoaded = <T,>(setter: (value: T) => void) => (value: T) => { setter(value); setDashboardLoading(false); };
    const stops = [
      subscribeHospitals(onLoaded(setHospitals), onError),
      subscribeUsers(onLoaded(setUsers), onError),
      subscribeCases(onLoaded(setCases), onError),
      subscribeActivity(onLoaded(setActivity), onError),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);
  const paramedics = users.filter((user) => user.role === 'paramedic' || user.role === 'healthpartner');

  const stats = useMemo(() => ({
    totalHospitals: hospitals.length,
    activeHospitals: hospitals.filter((hospital) => hospital.partner_status === 'active').length,
    suspendedHospitals: hospitals.filter((hospital) => hospital.partner_status === 'suspended').length,
    pendingApprovals: paramedics.filter((person) => person.status === 'pending').length,
    activeCases: cases.filter((emergencyCase) => !['completed', 'cancelled'].includes(emergencyCase.status)).length,
  }), [hospitals, paramedics, cases]);

  const activeHospitals = hospitals.filter((hospital) => hospital.partner_status === 'active').slice(0, 6);
  const pendingParamedics = paramedics.filter((person) => person.status === 'pending');
  const recentActivity = activity.slice(0, 6);

  return (
    <div>
      <PageHeader
        title="Super Admin Dashboard"
        description="Platform-wide operational overview and system health."
        breadcrumbs={[{ label: 'Super Admin' }, { label: 'Dashboard' }]}
        actions={
          <>
            <Button variant="outline" asChild><Link to="/admin/hospitals"><Building2 /> View Partners</Link></Button>
            <Button asChild><Link to="/admin/approvals"><UserCheck /> Review Approvals</Link></Button>
          </>
        }
      />

      {loadError && (
        <Alert variant="destructive" className="mb-6">
          <ShieldAlert />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-4">
            <span>Some dashboard data is unavailable: {loadError}</span>
            <Button variant="outline" size="xs" onClick={() => window.location.reload()}>Try Again</Button>
          </AlertDescription>
        </Alert>
      )}

      <section aria-label="Platform metrics" className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {dashboardLoading ? (
          Array.from({ length: 3 }, (_, index) => (
            <Card key={index} className="min-h-36 p-6">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="mt-4 h-8 w-20" />
              <Skeleton className="mt-4 h-4 w-40" />
            </Card>
          ))
        ) : (
          <>
            <Link to="/admin/hospitals" className="group block rounded-xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
              <KPICard plainIcon className="h-full group-hover:border-border-control group-focus-visible:border-ring" label="Health Partners" value={stats.totalHospitals} icon={<Building2 />} trend={`${stats.activeHospitals} active · ${stats.suspendedHospitals} suspended`} />
            </Link>
            <Link to="/admin/approvals" className="group block rounded-xl focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring">
              <KPICard plainIcon className="h-full group-hover:border-border-control group-focus-visible:border-ring" label="Pending Approvals" value={stats.pendingApprovals} icon={<UserCheck />} trend="Paramedic registrations" />
            </Link>
            <KPICard plainIcon label="Active Emergency Cases" value={stats.activeCases} icon={<Siren />} trend="Currently in progress" />
          </>
        )}
      </section>

      <section aria-label="Partner availability and actions" className="mb-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Health Partner Availability</CardTitle>
              <p className="mt-2 text-sm leading-5 text-muted-foreground">Bed capacity across active partners.</p>
            </div>
            <Button variant="link" size="xs" asChild><Link to="/admin/hospitals">View all</Link></Button>
          </CardHeader>
          <CardContent className="space-y-5">
            {dashboardLoading ? (
              Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="space-y-3">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-2 w-full" />
                </div>
              ))
            ) : activeHospitals.length === 0 ? (
              <EmptyState title="No active partners yet." message="Add a Health Partner to see availability here." action={<Button asChild><Link to="/admin/hospitals/new"><Plus /> Add Health Partner</Link></Button>} />
            ) : activeHospitals.map((hospital) => {
              const availability = hospital.max_bed_capacity
                ? Math.round((hospital.available_beds / hospital.max_bed_capacity) * 100)
                : 0;
              return (
                <div key={hospital.id} className="space-y-3">
                  <div className="flex items-center justify-between gap-4">
                    <Link to={`/admin/hospitals/${hospital.id}`} className="truncate text-sm font-semibold hover:underline">
                      {hospital.name}
                    </Link>
                    <span className="shrink-0 text-xs text-muted-foreground">Level {hospital.level}</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={availability} aria-valuemin={0} aria-valuemax={100} aria-label={`${hospital.name} available beds`}>
                      <div className="h-full rounded-full bg-success transition-all duration-200" style={{ width: `${availability}%` }} />
                    </div>
                    <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                      {hospital.available_beds}/{hospital.max_bed_capacity}
                    </span>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <Button variant="outline" className="h-auto min-h-16 w-full justify-start gap-4 whitespace-normal px-4 py-4 text-left" asChild>
              <Link to="/admin/hospitals/new">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary"><Plus /></span>
                <span><span className="block font-semibold">Add Health Partner</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Register a new hospital</span></span>
              </Link>
            </Button>
            <Button variant="outline" className="h-auto min-h-16 w-full justify-start gap-4 whitespace-normal px-4 py-4 text-left" asChild>
              <Link to="/admin/approvals">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-surface text-warning"><UserCheck /></span>
                <span><span className="block font-semibold">Review Approvals</span><span className="mt-1 block text-xs font-normal text-muted-foreground">{stats.pendingApprovals} pending</span></span>
              </Link>
            </Button>
            <Button variant="link" size="xs" className="h-8 px-0" asChild><Link to="/admin/users">Manage users <Users /></Link></Button>
          </CardContent>
        </Card>
      </section>

      <section aria-label="Approvals and activity" className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Pending User Approvals</CardTitle>
            <Button variant="link" size="xs" asChild><Link to="/admin/approvals">View all</Link></Button>
          </CardHeader>
          <CardContent className="p-0">
            {dashboardLoading ? (
              <div className="space-y-4 p-6">
                {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
              </div>
            ) : pendingParamedics.length === 0 ? (
              <EmptyState title="All caught up." message="There are no pending user approvals." />
            ) : (
              <div className="divide-y divide-border">
                {pendingParamedics.slice(0, 5).map((person) => (
                  <div key={person.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{person.full_name}</p>
                      <p className="mt-1 truncate text-xs text-muted-foreground">{person.email} · {person.role === 'healthpartner' ? 'Health Partner' : 'Paramedic'}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground">{new Date(person.registration_date).toLocaleDateString()}</span>
                      <Badge variant="warning">Pending</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent System Activity</CardTitle>
            <Button variant="link" size="xs" asChild><Link to="/admin/activity">View all</Link></Button>
          </CardHeader>
          <CardContent className="p-0">
            {dashboardLoading ? (
              <div className="space-y-4 p-6">
                {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
              </div>
            ) : recentActivity.length === 0 ? (
              <EmptyState title="No activity yet." message="New platform events will appear here." />
            ) : (
              <div className="divide-y divide-border">
                {recentActivity.map((entry) => (
                  <div key={entry.id} className="flex items-start gap-4 px-6 py-4">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${entry.status === 'success' ? 'bg-success-surface text-success' : entry.status === 'warning' ? 'bg-warning-surface text-warning' : entry.status === 'error' ? 'bg-danger-surface text-danger' : 'bg-secondary text-muted-foreground'}`}>
                      {entry.status === 'success' ? <TrendingUp /> : entry.status === 'warning' || entry.status === 'error' ? <ShieldAlert /> : <Clock />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{entry.action}</span>
                      <span className="mt-1 block truncate text-xs text-muted-foreground">{entry.description}</span>
                      <span className="mt-2 block text-xs text-muted-foreground">{entry.user} · {new Date(entry.timestamp).toLocaleString()}</span>
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}
