import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminPlaceholder, ForbiddenPage, NotFoundPage } from './fallbacks';
import { GuestOnly, RequireAuth, RequireRole } from './guards';
import { AppLayout } from '@/components/layout/AppLayout';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { VerifyEmailPage } from '@/features/auth/pages/VerifyEmailPage';
import { TransactionDetailPage } from '@/features/transactions/pages/TransactionDetailPage';
import { TransactionsPage } from '@/features/transactions/pages/TransactionsPage';
import { SendMoneyPage } from '@/features/transfers/pages/SendMoneyPage';
import { DashboardPage } from '@/features/wallet/pages/DashboardPage';
import { ComponentsPreview } from '@/features/dev/ComponentsPreview';
import { PlaceholderPage } from './placeholders';

/** App routes — authenticated screens live under the app layout shell. */
export function AppRouter(): React.JSX.Element {
  return (
    <Routes>
      <Route path="/login" element={<GuestOnly><LoginPage /></GuestOnly>} />
      <Route path="/register" element={<GuestOnly><RegisterPage /></GuestOnly>} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />

      <Route element={<RequireAuth><AppLayout /></RequireAuth>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/send" element={<SendMoneyPage />} />
        <Route path="/fund" element={<PlaceholderPage title="Fund wallet" hint="Top-up lands in Section 6." />} />
        <Route path="/transactions" element={<TransactionsPage />}>
          <Route path=":id" element={<TransactionDetailPage />} />
        </Route>
        <Route path="/settings" element={<PlaceholderPage title="Settings" hint="Profile and preferences land in a later section." />} />
        <Route path="/admin" element={<RequireRole role="admin"><AdminPlaceholder /></RequireRole>} />
      </Route>

      <Route path="/403" element={<ForbiddenPage />} />
      {/* DEV ONLY — Section 2 component catalog. No production links point here. */}
      <Route path="/dev/components" element={<ComponentsPreview />} />
      <Route index element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
