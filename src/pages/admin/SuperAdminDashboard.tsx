import { useMemo, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Clock, ShieldAlert, Siren, TrendingUp, UserCheck, Users,
} from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/Feedback';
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
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig,
} from '@/components/ui/primitives/chart';
import { Pie, PieChart } from 'recharts';

type DashboardSource = 'hospitals' | 'users' | 'cases' | 'activity';

const availabilityChartConfig = {
  available: { label: 'Available beds', color: 'var(--accent)' },
  unavailable: { label: 'Beds not available', color: 'var(--logo-on-dark)' },
} satisfies ChartConfig;

function DashboardMetricCard({
  label,
  value,
  icon,
  context,
  numerator,
  denominator,
  loading,
  error,
  href,
}: {
  label: string;
  value: number | string;
  icon: ReactNode;
  context: string;
  numerator: number;
  denominator: number;
  loading: boolean;
  error?: string;
  href?: string;
}) {
  const percentage = denominator > 0
    ? Math.min(100, Math.max(0, (numerator / denominator) * 100))
    : 0;
  const card = (
    <Card className={`h-full min-h-48 transition-colors duration-200 ${href ? 'group-hover:border-border-control' : ''}`}>
      <CardContent className="flex h-full flex-col gap-4 p-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-sm font-medium text-muted-foreground">{label}</p>
          <span className="shrink-0 text-muted-foreground [&_svg]:size-5">{icon}</span>
        </div>
        {loading ? (
          <div className="space-y-4" role="status" aria-label={`Loading ${label}`} aria-busy="true">
            <Skeleton className="h-10 w-24" />
            <Skeleton className="h-2 w-full" />
            <Skeleton className="h-4 w-40" />
          </div>
        ) : (
          <>
            <p className="text-[length:var(--type-h1-size)] font-bold leading-[var(--type-h1-line)] tabular-nums">
              {error ? '—' : value}
            </p>
            <div className="mt-auto space-y-2">
              <div
                className="h-2 overflow-hidden rounded-full bg-secondary"
                role={error ? undefined : 'progressbar'}
                aria-label={error ? undefined : `${label} current proportion`}
                aria-valuenow={error ? undefined : Math.round(percentage)}
                aria-valuemin={error ? undefined : 0}
                aria-valuemax={error ? undefined : 100}
              >
                <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${error ? 0 : percentage}%` }} />
              </div>
              <p className="text-xs leading-4 text-muted-foreground">
                {error ? 'Current data unavailable.' : context}
              </p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );

  if (!href) return card;
  return (
    <Link
      to={href}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      aria-label={`${label}: ${error ? 'data unavailable' : `${value}. ${context}`}`}
    >
      {card}
    </Link>
  );
}

export function SuperAdminDashboard() {
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [cases, setCases] = useState<{ id: string; status: string }[]>([]);
  const [activity, setActivity] = useState<ActivityLog[]>([]);
  const [sourceLoading, setSourceLoading] = useState<Record<DashboardSource, boolean>>({
    hospitals: true,
    users: true,
    cases: true,
    activity: true,
  });
  const [sourceErrors, setSourceErrors] = useState<Partial<Record<DashboardSource, string>>>({});
  useEffect(() => {
    const onError = (source: DashboardSource) => (error: Error) => {
      setSourceErrors((previous) => ({ ...previous, [source]: error.message }));
      setSourceLoading((previous) => ({ ...previous, [source]: false }));
    };
    const onLoaded = <T,>(source: DashboardSource, setter: (value: T) => void) => (value: T) => {
      setter(value);
      setSourceLoading((previous) => ({ ...previous, [source]: false }));
      setSourceErrors((previous) => {
        const next = { ...previous };
        delete next[source];
        return next;
      });
    };
    const stops = [
      subscribeHospitals(onLoaded('hospitals', setHospitals), onError('hospitals')),
      subscribeUsers(onLoaded('users', setUsers), onError('users')),
      subscribeCases(onLoaded('cases', setCases), onError('cases')),
      subscribeActivity(onLoaded('activity', setActivity), onError('activity')),
    ];
    return () => stops.forEach((stop) => stop());
  }, []);
  const paramedics = useMemo(
    () => users.filter((user) => user.role === 'paramedic' || user.role === 'healthpartner'),
    [users],
  );
  const activePartners = useMemo(
    () => hospitals.filter((hospital) => hospital.partner_status === 'active'),
    [hospitals],
  );

  const stats = useMemo(() => ({
    totalHospitals: hospitals.length,
    activeHospitals: activePartners.length,
    suspendedHospitals: hospitals.filter((hospital) => hospital.partner_status === 'suspended').length,
    pendingApprovals: paramedics.filter((person) => person.status === 'pending').length,
    registeredUsers: paramedics.length,
    activeCases: cases.filter((emergencyCase) => !['completed', 'cancelled'].includes(emergencyCase.status)).length,
    totalCases: cases.length,
  }), [hospitals, activePartners, paramedics, cases]);

  const activeHospitals = activePartners.slice(0, 6);
  const pendingParamedics = useMemo(
    () => paramedics.filter((person) => person.status === 'pending'),
    [paramedics],
  );
  const recentActivity = activity.slice(0, 6);
  const availability = useMemo(() => activePartners.reduce((total, hospital) => {
    const capacity = Number.isFinite(hospital.max_bed_capacity)
      ? Math.max(0, hospital.max_bed_capacity)
      : 0;
    const available = Number.isFinite(hospital.available_beds)
      ? Math.min(capacity, Math.max(0, hospital.available_beds))
      : 0;
    return {
      capacity: total.capacity + capacity,
      available: total.available + available,
    };
  }, { capacity: 0, available: 0 }), [activePartners]);
  const availabilityChart = [
    { key: 'available', value: availability.available, fill: 'var(--color-available)' },
    { key: 'unavailable', value: availability.capacity - availability.available, fill: 'var(--color-unavailable)' },
  ];
  const availabilityLegend = [
    { key: 'available', label: 'Available', value: availability.available },
    { key: 'unavailable', label: 'Not available', value: availability.capacity - availability.available },
  ] as const;
  const loadError = Object.entries(sourceErrors)
    .map(([source, message]) => `${source}: ${message}`)
    .join(' · ');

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
        <DashboardMetricCard
          label="Health Partners"
          value={stats.totalHospitals}
          icon={<Building2 />}
          context={stats.totalHospitals === 0 ? 'No partner records yet.' : `${stats.activeHospitals} active · ${stats.suspendedHospitals} suspended`}
          numerator={stats.activeHospitals}
          denominator={stats.totalHospitals}
          loading={sourceLoading.hospitals}
          error={sourceErrors.hospitals}
          href="/admin/hospitals"
        />
        <DashboardMetricCard
          label="Pending Approvals"
          value={stats.pendingApprovals}
          icon={<UserCheck />}
          context={stats.registeredUsers === 0 ? 'No registered users yet.' : `${stats.pendingApprovals} of ${stats.registeredUsers} registered users`}
          numerator={stats.pendingApprovals}
          denominator={stats.registeredUsers}
          loading={sourceLoading.users}
          error={sourceErrors.users}
          href="/admin/approvals"
        />
        <DashboardMetricCard
          label="Active Emergency Cases"
          value={stats.activeCases}
          icon={<Siren />}
          context={stats.totalCases === 0 ? 'No recorded cases yet.' : `${stats.activeCases} of ${stats.totalCases} recorded cases`}
          numerator={stats.activeCases}
          denominator={stats.totalCases}
          loading={sourceLoading.cases}
          error={sourceErrors.cases}
        />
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
          <CardContent>
            {sourceLoading.hospitals ? (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2" role="status" aria-label="Loading partner availability" aria-busy="true">
                <div className="flex flex-col items-center gap-6 rounded-2xl bg-surface-dark p-6">
                  <Skeleton className="aspect-square w-full rounded-full bg-sidebar-accent" />
                  <div className="flex w-full gap-4">
                    <Skeleton className="h-4 flex-1 bg-sidebar-accent" />
                    <Skeleton className="h-4 flex-1 bg-sidebar-accent" />
                  </div>
                </div>
                <div className="space-y-6">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div key={index} className="space-y-3">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-2 w-full" />
                    </div>
                  ))}
                </div>
              </div>
            ) : sourceErrors.hospitals ? (
              <Alert variant="destructive">
                <ShieldAlert />
                <AlertDescription>Partner availability could not be loaded. Use Try Again above.</AlertDescription>
              </Alert>
            ) : activePartners.length === 0 ? (
              <>
                <EmptyState title="No active partners yet." message="Add a Health Partner to see availability here." />
                {/*
                <Button asChild><Link to="/admin/hospitals/new"><Plus /> Add Health Partner</Link></Button>
                */}
              </>
            ) : (
              <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
                {availability.capacity === 0 ? (
                  <div className="rounded-2xl border border-border">
                    <EmptyState title="Bed capacity not reported." message="Active partners have not recorded bed capacity yet." />
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-6 rounded-2xl bg-surface-dark p-6">
                    <p className="w-full text-xs font-medium text-[var(--nav-text-muted)]">Current capacity across active partners</p>
                    <div className="relative aspect-square w-full">
                      <ChartContainer
                        config={availabilityChartConfig}
                        className="h-full w-full"
                        role="img"
                        aria-label={`Bed availability: ${availability.available} available and ${availability.capacity - availability.available} not available, out of ${availability.capacity} total beds.`}
                      >
                        <PieChart>
                          <Pie
                            data={availabilityChart}
                            dataKey="value"
                            nameKey="key"
                            innerRadius="62%"
                            outerRadius="82%"
                            stroke="var(--surface-dark)"
                            strokeWidth={4}
                          />
                          <ChartTooltip cursor={false} content={<ChartTooltipContent nameKey="key" />} />
                        </PieChart>
                      </ChartContainer>
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-[length:var(--type-h2-size)] font-semibold leading-[var(--type-h2-line)] tabular-nums text-sidebar-foreground">
                          {availability.capacity.toLocaleString()}
                        </span>
                        <span className="text-xs text-[var(--nav-text-muted)]">Total beds</span>
                      </div>
                    </div>
                    <div className="grid w-full grid-cols-2 gap-4" role="list" aria-label="Bed availability legend">
                      {availabilityLegend.map((item) => (
                        <div key={item.key} role="listitem" className="flex min-w-0 items-center gap-2">
                          <span className="size-3 shrink-0 rounded-full" style={{ backgroundColor: availabilityChartConfig[item.key].color }} />
                          <span className="min-w-0 flex-1 truncate text-xs text-[var(--nav-text-muted)]">{item.label}</span>
                          <span className="text-xs font-semibold tabular-nums text-sidebar-foreground">{item.value.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <div className="space-y-6" aria-label="Active partner bed capacity">
                  {activeHospitals.map((hospital) => {
                    const capacity = Number.isFinite(hospital.max_bed_capacity)
                      ? Math.max(0, hospital.max_bed_capacity)
                      : 0;
                    const bedsAvailable = Number.isFinite(hospital.available_beds)
                      ? Math.min(capacity, Math.max(0, hospital.available_beds))
                      : 0;
                    const availabilityPercent = capacity
                      ? Math.round((bedsAvailable / capacity) * 100)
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
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-valuenow={availabilityPercent} aria-valuemin={0} aria-valuemax={100} aria-label={`${hospital.name} available beds`}>
                            <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${availabilityPercent}%` }} />
                          </div>
                          <span className="shrink-0 text-xs font-medium tabular-nums text-muted-foreground">
                            {hospital.available_beds}/{hospital.max_bed_capacity}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Quick Actions</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {/*
            <Button variant="outline" className="h-auto min-h-16 w-full justify-start gap-4 whitespace-normal px-4 py-4 text-left" asChild>
              <Link to="/admin/hospitals/new">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary"><Plus /></span>
                <span><span className="block font-semibold">Add Health Partner</span><span className="mt-1 block text-xs font-normal text-muted-foreground">Register a new hospital</span></span>
              </Link>
            </Button>
            */}
            <Button variant="outline" className="h-auto min-h-16 w-full justify-start gap-4 whitespace-normal px-4 py-4 text-left" asChild>
              <Link to="/admin/approvals">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-surface text-warning"><UserCheck /></span>
                <span>
                  <span className="block font-semibold">Review Approvals</span>
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">
                    {sourceLoading.users ? 'Loading approvals' : sourceErrors.users ? 'Approvals unavailable' : `${stats.pendingApprovals} pending`}
                  </span>
                </span>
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
            {sourceLoading.users ? (
              <div className="space-y-4 p-6">
                {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
              </div>
            ) : sourceErrors.users ? (
              <p className="p-6 text-sm text-danger" role="alert">Pending approvals could not be loaded.</p>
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
            {sourceLoading.activity ? (
              <div className="space-y-4 p-6">
                {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-12 w-full" />)}
              </div>
            ) : sourceErrors.activity ? (
              <p className="p-6 text-sm text-danger" role="alert">Recent activity could not be loaded.</p>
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
