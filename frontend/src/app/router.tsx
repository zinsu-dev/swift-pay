import { Suspense, lazy, type ComponentType } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ForbiddenPage, NotFoundPage } from './fallbacks';
import { GuestOnly, RequireAuth, RequireRole } from './guards';
import { AppLayout } from '@/components/layout/AppLayout';
import { Skeleton } from '@/components/ui';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

/* Route-level code splitting: each group lands in its own chunk. */
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const VerifyEmailPage = lazy(() => import('@/features/auth/pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })));
const DashboardPage = lazy(() => import('@/features/wallet/pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const SendMoneyPage = lazy(() => import('@/features/transfers/pages/SendMoneyPage').then((m) => ({ default: m.SendMoneyPage })));
const FundWalletPage = lazy(() => import('@/features/wallet/pages/FundWalletPage').then((m) => ({ default: m.FundWalletPage })));
const FundCallbackPage = lazy(() => import('@/features/wallet/pages/FundCallbackPage').then((m) => ({ default: m.FundCallbackPage })));
const TransactionsPage = lazy(() => import('@/features/transactions/pages/TransactionsPage').then((m) => ({ default: m.TransactionsPage })));
const TransactionDetailPage = lazy(() =>
  import('@/features/transactions/pages/TransactionDetailPage').then((m) => ({ default: m.TransactionDetailPage })),
);
const SettingsPage = lazy(() => import('@/features/settings/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AdminOverviewPage = lazy(() => import('@/features/admin/pages/AdminOverviewPage').then((m) => ({ default: m.AdminOverviewPage })));
const AdminUsersPage = lazy(() => import('@/features/admin/pages/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })));
const AdminUserDetailPage = lazy(() => import('@/features/admin/pages/AdminUserDetailPage').then((m) => ({ default: m.AdminUserDetailPage })));
const AdminTransactionsPage = lazy(() =>
  import('@/features/admin/pages/AdminTransactionsPage').then((m) => ({ default: m.AdminTransactionsPage })),
);
const ComponentsPreview = lazy(() => import('@/features/dev/ComponentsPreview').then((m) => ({ default: m.ComponentsPreview })));

/** Accessible loading state shown while a route chunk loads. */
export function RouteFallback(): React.JSX.Element {
  return (
    <div role="status" aria-label="Loading page" className="space-y-3 py-4">
      <Skeleton variant="line" className="h-8 w-1/3" />
      <Skeleton variant="card" />
      <Skeleton variant="line" className="h-14" />
    </div>
  );
}

function Titled({ title, children }: { title: string; children: React.ReactNode }): React.JSX.Element {
  useDocumentTitle(title);
  return <>{children}</>;
}

function lazyPage(title: string, Component: ComponentType): React.JSX.Element {
  return (
    <Titled title={title}>
      <Component />
    </Titled>
  );
}

/** App routes — authenticated screens live under the app layout shell. */
export function AppRouter(): React.JSX.Element {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/login" element={<GuestOnly>{lazyPage('Log in', LoginPage)}</GuestOnly>} />
        <Route path="/register" element={<GuestOnly>{lazyPage('Create account', RegisterPage)}</GuestOnly>} />
        <Route path="/verify-email" element={lazyPage('Verify email', VerifyEmailPage)} />

        <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
          <Route path="/dashboard" element={lazyPage('Dashboard', DashboardPage)} />
          <Route path="/send" element={lazyPage('Send money', SendMoneyPage)} />
          <Route path="/fund" element={lazyPage('Fund wallet', FundWalletPage)} />
          <Route path="/fund/callback" element={lazyPage('Confirming payment', FundCallbackPage)} />
          <Route path="/transactions" element={lazyPage('Transactions', TransactionsPage)}>
            <Route path=":id" element={lazyPage('Transaction detail', TransactionDetailPage)} />
          </Route>
          <Route path="/settings" element={lazyPage('Settings', SettingsPage)} />
          <Route path="/admin" element={<RequireRole role="admin">{lazyPage('Admin overview', AdminOverviewPage)}</RequireRole>} />
          <Route path="/admin/users" element={<RequireRole role="admin">{lazyPage('Admin users', AdminUsersPage)}</RequireRole>} />
          <Route path="/admin/users/:id" element={<RequireRole role="admin">{lazyPage('Admin user detail', AdminUserDetailPage)}</RequireRole>} />
          <Route path="/admin/transactions" element={<RequireRole role="admin">{lazyPage('Admin transactions', AdminTransactionsPage)}</RequireRole>} />
        </Route>

        <Route path="/403" element={<Titled title="Access denied"><ForbiddenPage /></Titled>} />
        {/* DEV ONLY — Section 2 component catalog. No production links point here. */}
        <Route path="/dev/components" element={lazyPage('Components', ComponentsPreview)} />
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="*" element={<Titled title="Page not found"><NotFoundPage /></Titled>} />
      </Routes>
    </Suspense>
  );
}
