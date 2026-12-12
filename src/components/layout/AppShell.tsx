import { type ReactNode, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import {
  Activity, Bell, Building2, ChevronDown, History, LayoutDashboard,
  LogOut, Plus, ShieldCheck, Siren, Stethoscope, Users,
  UserCheck, Truck, BedDouble,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Logo } from '@/components/ui/Logo';
import type { UserRole, ActivityLog, Notification } from '@/types';
import { markAdminActivityRead, subscribeActivity, subscribeAdminActivityReadAt } from '@/services/adminFirebase';
import { markAllNotificationsRead, markNotificationRead, subscribeUserNotifications } from '@/services/notificationFirestore';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarHeader, SidebarInset,
  SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider,
  SidebarTrigger, useSidebar,
} from '@/components/ui/primitives/sidebar';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/primitives/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/primitives/popover';
import { Alert, AlertDescription } from '@/components/ui/primitives/alert';
import { Button } from '@/components/ui/primitives/button';
import { useToast } from '@/components/ui/Toast';

interface NavItem {
  label: string;
  icon: ReactNode;
  path: string;
}

const navByRole: Record<UserRole, NavItem[]> = {
  superadmin: [
    { label: 'Dashboard', icon: <LayoutDashboard />, path: '/admin/dashboard' },
    { label: 'Health Partners', icon: <Building2 />, path: '/admin/hospitals' },
    { label: 'User Approvals', icon: <UserCheck />, path: '/admin/approvals' },
    { label: 'User Management', icon: <Users />, path: '/admin/users' },
    { label: 'Activity Logs', icon: <Activity />, path: '/admin/activity' },
  ],
  healthpartner: [
    { label: 'Dashboard', icon: <LayoutDashboard />, path: '/hospital/dashboard' },
    { label: 'Incoming Emergencies', icon: <Siren />, path: '/hospital/emergencies' },
    { label: 'Hospital Profile', icon: <Building2 />, path: '/hospital/profile' },
    { label: 'Services', icon: <Stethoscope />, path: '/hospital/services' },
    { label: 'Bed Availability', icon: <BedDouble />, path: '/hospital/beds' },
  ],
  paramedic: [
    { label: 'New Emergency', icon: <Plus />, path: '/dispatch/new-case' },
    { label: 'Active Dispatches', icon: <Truck />, path: '/dispatch/active' },
    { label: 'Emergency Cases', icon: <Siren />, path: '/dispatch/cases' },
    { label: 'Dispatch History', icon: <History />, path: '/dispatch/history' },
    { label: 'Dashboard', icon: <LayoutDashboard />, path: '/dispatch/dashboard' },
  ],
};

const roleLabels: Record<UserRole, string> = {
  superadmin: 'Super Admin',
  healthpartner: 'Health Partner',
  paramedic: 'Paramedic Dispatch',
};

function RoleNavigation({ items, isActive }: { items: NavItem[]; isActive: (path: string) => boolean }) {
  const { isMobile, setOpenMobile } = useSidebar();

  return (
    <SidebarMenu className="gap-2 px-4 py-6 group-data-[collapsible=icon]:px-2">
      {items.map((item) => (
        <SidebarMenuItem key={item.path}>
          <SidebarMenuButton
            asChild
            isActive={isActive(item.path)}
            tooltip={item.label}
            className="h-12 gap-3 rounded-xl px-4 text-sm font-medium text-sidebar-foreground/90 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:shadow-sm group-data-[collapsible=icon]:mx-auto"
          >
            <Link to={item.path} onClick={() => { if (isMobile) setOpenMobile(false); }}>
              {item.icon}
              <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      ))}
    </SidebarMenu>
  );
}

function AppShellContent() {
  const { user, logout } = useAuth();
  const { state: sidebarState, isMobile } = useSidebar();
  const { toast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notificationError, setNotificationError] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [adminActivityReadAt, setAdminActivityReadAt] = useState<string | null>(null);
  const userId = user?.id;
  const userRole = user?.role;

  useEffect(() => {
    if (!userId || !userRole) return;
    setNotificationError('');
    if (userRole === 'superadmin') {
      return subscribeActivity(
        (items: ActivityLog[]) => {
          setNotifications(items.map((activity) => ({
            id: activity.id,
            role: 'superadmin',
            type: 'system',
            title: activity.action,
            message: activity.description,
            timestamp: activity.timestamp,
            read: adminActivityReadAt !== null && Date.parse(activity.timestamp) <= Date.parse(adminActivityReadAt),
          })));
          setNotificationError('');
        },
        () => setNotificationError('Recent activity is unavailable.'),
      );
    }
    return subscribeUserNotifications(
      userId,
      (items) => { setNotifications(items); setNotificationError(''); },
      () => setNotificationError('Notifications are unavailable. Check your connection and try again.'),
    );
  }, [userId, userRole, adminActivityReadAt]);

  useEffect(() => {
    if (!userId || userRole !== 'superadmin') {
      setAdminActivityReadAt(null);
      return;
    }
    return subscribeAdminActivityReadAt(
      userId,
      setAdminActivityReadAt,
      () => setNotificationError('Activity notification status is unavailable.'),
    );
  }, [userId, userRole]);

  if (!user) return null;

  const navItems = navByRole[user.role] || [];
  const unreadCount = user.role === 'superadmin' && adminActivityReadAt === null
    ? 0
    : notifications.filter((notification) => !notification.read).length;
  const isActive = (path: string) => {
    if (path === location.pathname) return true;
    return location.pathname.startsWith(path) && path !== `/${user.role.split('_')[0]}`;
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate('/login');
    } catch (error) {
      toast('error', error instanceof Error ? error.message : 'Unable to log out. Please try again.');
    }
  };

  const handleNotificationsOpenChange = (open: boolean) => {
    setNotifOpen(open);
    if (!open) return;
    if (user.role === 'superadmin') {
      void markAdminActivityRead().catch(() => setNotificationError('Activity notifications could not be marked as read.'));
      return;
    }
    void markAllNotificationsRead(notifications).catch(() => setNotificationError('Notifications could not be marked as read.'));
  };

  return (
    <div className="flex h-screen min-h-0 w-full min-w-0 overflow-hidden bg-background">
      <Sidebar collapsible="icon" className="border-sidebar-border">
        <SidebarHeader className="h-16 justify-center border-b border-sidebar-border px-6 py-0 group-data-[collapsible=icon]:px-0">
          <div className="flex w-full justify-start group-data-[collapsible=icon]:justify-center">
            <Logo size="sm" light showText={isMobile || sidebarState === 'expanded'} />
          </div>
        </SidebarHeader>
        <SidebarContent>
          <RoleNavigation items={navItems} isActive={isActive} />
        </SidebarContent>
        <SidebarFooter className="border-t border-sidebar-border p-4 group-data-[collapsible=icon]:p-2">
          <div className="flex items-center gap-3 px-2 py-2 text-xs text-nav-text-muted group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
            <ShieldCheck size={16} aria-hidden="true" />
            <span className="group-data-[collapsible=icon]:hidden">Rescue Link Workspace</span>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset className="min-h-0 min-w-0 w-full flex-1 overflow-hidden">
        <header className="relative z-10 flex h-16 shrink-0 items-center justify-between border-b border-border bg-background px-4 md:px-6">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="shrink-0" aria-label="Toggle navigation" />
            <span className="hidden text-sm font-medium text-muted-foreground sm:block">
              {roleLabels[user.role]}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Popover open={notifOpen} onOpenChange={handleNotificationsOpenChange}>
              <PopoverTrigger asChild>
                <Button variant="ghost" size="icon" className="relative size-12" aria-label="Notifications">
                  <Bell />
                  {unreadCount > 0 && (
                    <span className="absolute right-2 top-2 flex size-4 items-center justify-center rounded-full bg-destructive text-[10px] font-bold text-destructive-foreground">
                      {unreadCount}
                    </span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="max-h-96 w-80 overflow-y-auto p-0">
                <div className="flex items-center justify-between border-b border-border px-4 py-3">
                  <h2 className="text-sm font-semibold">Notifications</h2>
                  {user.role === 'superadmin' ? (
                    <Button variant="link" size="sm" onClick={() => { navigate('/admin/activity'); setNotifOpen(false); }}>
                      View all activity
                    </Button>
                  ) : (
                    <Button
                      variant="link"
                      size="sm"
                      onClick={() => { void markAllNotificationsRead(notifications).catch(() => setNotificationError('Notifications could not be marked as read.')); }}
                    >
                      Mark all read
                    </Button>
                  )}
                </div>
                {notificationError && (
                  <Alert variant="destructive" className="m-4">
                    <AlertDescription>{notificationError}</AlertDescription>
                  </Alert>
                )}
                {notifications.length === 0 ? (
                  <p className="px-4 py-8 text-center text-sm text-muted-foreground">
                    {notificationError ? 'Please try again later.' : 'You’re all caught up.'}
                  </p>
                ) : (
                  notifications.slice(0, 8).map((notification) => (
                    <button
                      key={notification.id}
                      type="button"
                      onClick={() => {
                        if (user.role === 'superadmin') {
                          navigate('/admin/activity');
                        } else {
                          void markNotificationRead(notification.id).catch(() => setNotificationError('This notification could not be marked as read.'));
                          if (notification.case_id) {
                            navigate(user.role === 'healthpartner' ? `/hospital/emergencies/${notification.case_id}` : `/dispatch/active/${notification.case_id}`);
                          }
                        }
                        setNotifOpen(false);
                      }}
                      className="flex w-full items-start gap-3 border-b border-border px-4 py-3 text-left transition-colors hover:bg-secondary"
                    >
                      <span className={`mt-1.5 size-2 shrink-0 rounded-full ${notification.read ? 'bg-transparent' : 'bg-accent'}`} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">{notification.title}</span>
                        <span className="mt-1 block text-xs text-muted-foreground">{notification.message}</span>
                        <span className="mt-2 block text-xs text-muted-foreground">{new Date(notification.timestamp).toLocaleString()}</span>
                      </span>
                    </button>
                  ))
                )}
              </PopoverContent>
            </Popover>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="relative z-10 flex h-12 shrink-0 items-center gap-3 rounded-xl px-2 text-sm font-medium transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Profile menu for ${user.full_name}`}
                >
                  <span
                    className="flex size-9 items-center justify-center rounded-full text-sm font-semibold text-primary-foreground"
                    style={{ backgroundColor: user.avatar_color }}
                    aria-hidden="true"
                  >
                    {user.full_name.split(' ').map((part) => part[0]).join('').slice(0, 2)}
                  </span>
                  <span className="hidden min-w-0 text-left sm:block">
                    <span className="block truncate text-sm font-medium leading-tight">{user.full_name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{roleLabels[user.role]}</span>
                  </span>
                  <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel>
                  <span className="block truncate text-sm">{user.full_name}</span>
                  <span className="mt-1 block text-xs font-normal text-muted-foreground">{roleLabels[user.role]}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={handleLogout}>
                  <LogOut /> Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <div className="min-h-0 min-w-0 w-full flex-1 overflow-x-hidden overflow-y-auto">
          <div className="mx-auto min-h-full w-full max-w-screen-2xl min-w-0 px-4 py-6 md:px-6 lg:px-8">
            <Outlet />
          </div>
        </div>
      </SidebarInset>
    </div>
  );
}

export function AppShell() {
  return (
    <SidebarProvider>
      <AppShellContent />
    </SidebarProvider>
  );
}
