import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazy, Suspense, type ReactNode } from 'react';
import { AuthProvider, useAuth, getDashboardPath } from '@/context/AuthContext';
import { ToastProvider } from '@/components/ui/Toast';
import { AppShell } from '@/components/layout/AppShell';
import { Logo } from '@/components/ui/Logo';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/primitives/alert';
import { Button } from '@/components/ui/primitives/button';
import {
  Card, CardContent, CardHeader, CardTitle,
} from '@/components/ui/primitives/card';
import { Skeleton } from '@/components/ui/primitives/skeleton';
import { TooltipProvider } from '@/components/ui/primitives/tooltip';

import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage, PendingApprovalPage } from '@/pages/auth/RegisterPage';
import { AccessDeniedPage } from '@/pages/auth/AccessDeniedPage';

import { SuperAdminDashboard } from '@/pages/admin/SuperAdminDashboard';
import { HealthPartnersPage, AddHealthPartnerPage } from '@/pages/admin/HealthPartnersPage';
import { HospitalDetailsPage, EditHospitalPage } from '@/pages/admin/HospitalDetailsPage';
import { ParamedicApprovalsPage } from '@/pages/admin/ParamedicApprovalsPage';
import { UserManagementPage } from '@/pages/admin/UserManagementPage';
import { ActivityLogsPage } from '@/pages/admin/ActivityLogsPage';
import { GeneralErrorPage, HomePage, NetworkErrorPage, NotFoundPage } from '@/pages/public/Pages';

import { HospitalDashboard } from '@/pages/hospital/HospitalDashboard';
import { HospitalProfilePage } from '@/pages/hospital/HospitalProfilePage';
import { ServicesPage } from '@/pages/hospital/ServicesPage';
import { BedAvailabilityPage } from '@/pages/hospital/BedAvailabilityPage';
import { HospitalEmergenciesPage, HospitalEmergencyDetailsPage } from '@/pages/hospital/HospitalEmergenciesPage';

const DispatchDashboard = lazy(() => import('@/pages/dispatch/DispatchDashboard').then((module) => ({ default: module.DispatchDashboard })));
const EmergencyCasesPage = lazy(() => import('@/pages/dispatch/EmergencyCasesPage').then((module) => ({ default: module.EmergencyCasesPage })));
const NewEmergencyCasePage = lazy(() => import('@/pages/dispatch/NewEmergencyCasePage').then((module) => ({ default: module.NewEmergencyCasePage })));
const HospitalMatchingPage = lazy(() => import('@/pages/dispatch/HospitalMatchingPage').then((module) => ({ default: module.HospitalMatchingPage })));
const HospitalComparisonPage = lazy(() => import('@/pages/dispatch/HospitalComparisonPage').then((module) => ({ default: module.HospitalComparisonPage })));
const HospitalConfirmationPage = lazy(() => import('@/pages/dispatch/HospitalConfirmationPage').then((module) => ({ default: module.HospitalConfirmationPage })));
const ActiveDispatchesPage = lazy(() => import('@/pages/dispatch/ActiveDispatchesPage').then((module) => ({ default: module.ActiveDispatchesPage })));
const DispatchNavigationPage = lazy(() => import('@/pages/dispatch/DispatchNavigationPage').then((module) => ({ default: module.DispatchNavigationPage })));
const DispatchDetailsPage = lazy(() => import('@/pages/dispatch/DispatchDetailsPage').then((module) => ({ default: module.DispatchDetailsPage })));
const DispatchHistoryPage = lazy(() => import('@/pages/dispatch/DispatchHistoryPage').then((module) => ({ default: module.DispatchHistoryPage })));

import type { UserRole } from '@/types';

function ProtectedRoute({ children, roles }: { children: ReactNode; roles?: UserRole[] }) {
  const { user, isLoading, associationStatus, associatedHospital, authError } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="flex w-full max-w-sm flex-col items-center gap-6">
          <Logo size="md" />
          <Skeleton className="h-2 w-full" />
        </div>
      </div>
    );
  }

  if (!user) {
    if (authError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
          <Card className="w-full max-w-lg p-6">
            <CardHeader className="items-center border-b-0 px-0 pt-0 text-center">
              <Logo size="md" />
              <CardTitle className="mt-4 text-xl">Sign-in check unavailable</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 px-0 pb-0">
              <Alert variant="destructive">
                <AlertTitle>Access check failed</AlertTitle>
                <AlertDescription>{authError}</AlertDescription>
              </Alert>
              <Button className="w-full" onClick={() => window.location.reload()}>Retry</Button>
            </CardContent>
          </Card>
        </main>
      );
    }
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <AccessDeniedPage />;
  }

  if (user.role === 'healthpartner' && associationStatus !== 'ready') {
    const message = associationStatus === 'missing'
      ? 'Your approved account does not have a hospital association yet.'
      : associationStatus === 'invalid'
        ? 'Your hospital association could not be verified against the trusted hospital record.'
        : 'The hospital association could not be loaded. Check your connection and reload this page.';
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4 py-8">
        <Card className="w-full max-w-lg p-6">
          <CardHeader className="items-center border-b-0 px-0 pt-0 text-center">
            <Logo size="md" />
            <CardTitle className="mt-4 text-xl">Health Partner association unavailable</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 px-0 pb-0">
            <Alert variant="destructive" role="alert">
              <AlertTitle>Association check failed</AlertTitle>
              <AlertDescription>{message}</AlertDescription>
            </Alert>
            {associatedHospital && <p className="text-sm text-muted-foreground">Associated partner: {associatedHospital.name}</p>}
            <p className="text-sm text-muted-foreground">Ask a Super Admin to verify the hospital and account association.</p>
            <Button className="w-full" onClick={() => window.location.reload()}>Retry</Button>
          </CardContent>
        </Card>
      </main>
    );
  }

  return <>{authError && <Alert className="rounded-none border-x-0 border-t-0 border-warning-surface bg-warning-surface px-6 text-warning" role="status"><AlertDescription>{authError}</AlertDescription></Alert>}{children}</>;
}

function RoleRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-background"><Skeleton className="h-2 w-48" /></div>;
  if (!user) return <HomePage />;
  return <Navigate to={getDashboardPath(user.role)} replace />;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/pending-approval" element={<PendingApprovalPage />} />
      <Route path="/offline" element={<NetworkErrorPage />} />
      <Route path="/error" element={<GeneralErrorPage />} />

      {/* Super Admin routes */}
      <Route path="/admin" element={<ProtectedRoute roles={['superadmin']}><AppShell /></ProtectedRoute>}>
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<SuperAdminDashboard />} />
        <Route path="hospitals" element={<HealthPartnersPage />} />
        <Route path="hospitals/new" element={<AddHealthPartnerPage />} />
        <Route path="hospitals/:id" element={<HospitalDetailsPage />} />
        <Route path="hospitals/:id/edit" element={<EditHospitalPage />} />
        <Route path="approvals" element={<ParamedicApprovalsPage />} />
        <Route path="users" element={<UserManagementPage />} />
        <Route path="activity" element={<ActivityLogsPage />} />
      </Route>

      {/* Health Partner routes */}
      <Route path="/hospital" element={<ProtectedRoute roles={['healthpartner']}><AppShell /></ProtectedRoute>}>
        <Route index element={<Navigate to="/hospital/dashboard" replace />} />
        <Route path="dashboard" element={<HospitalDashboard />} />
        <Route path="profile" element={<HospitalProfilePage />} />
        <Route path="services" element={<ServicesPage />} />
        <Route path="beds" element={<BedAvailabilityPage />} />
        <Route path="emergencies" element={<HospitalEmergenciesPage />} />
        <Route path="emergencies/:caseId" element={<HospitalEmergencyDetailsPage />} />
      </Route>

      {/* Paramedic Dispatch routes */}
      <Route path="/dispatch" element={<ProtectedRoute roles={['paramedic']}><Suspense fallback={<div className="flex min-h-64 items-center justify-center text-sm text-navy-500" role="status">Loading dispatch workspace…</div>}><AppShell /></Suspense></ProtectedRoute>}>
        <Route index element={<Navigate to="/dispatch/new-case" replace />} />
        <Route path="dashboard" element={<DispatchDashboard />} />
        <Route path="cases" element={<EmergencyCasesPage />} />
        <Route path="cases/:caseId" element={<DispatchDetailsPage />} />
        <Route path="new-case" element={<NewEmergencyCasePage />} />
        <Route path="matching/:caseId" element={<HospitalMatchingPage />} />
        <Route path="compare/:caseId" element={<HospitalComparisonPage />} />
        <Route path="confirm/:caseId" element={<HospitalConfirmationPage />} />
        <Route path="active" element={<ActiveDispatchesPage />} />
        <Route path="active/:caseId" element={<DispatchNavigationPage />} />
        <Route path="history" element={<DispatchHistoryPage />} />
      </Route>

      {/* Default redirect */}
      <Route path="/" element={<RoleRedirect />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <TooltipProvider>
          <ToastProvider>
            <AppRoutes />
          </ToastProvider>
        </TooltipProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
