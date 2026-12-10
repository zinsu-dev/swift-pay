import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { getGreeting } from '@/lib/greeting';
import { useAuth } from '@/features/auth/useAuth';
import { PendingFundingBanner } from '../components/PendingFundingBanner';
import { QuickActions } from '../components/QuickActions';
import { RecentTransactions } from '../components/RecentTransactions';
import { SpendingChart } from '../components/SpendingChart';
import { WalletBalance } from '../components/WalletBalance';

/** Dashboard: greeting, balance, quick actions, recent activity, spending. */
export function DashboardPage(): React.JSX.Element {
  useDocumentTitle('Dashboard');
  const { user } = useAuth();
  const firstName = user?.name.trim().split(/\s+/)[0] ?? 'there';

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-text">
          {getGreeting()}, {firstName}
        </h1>
        <p className="mt-0.5 text-sm text-text-secondary">Here&apos;s what&apos;s happening with your money.</p>
      </div>

      <PendingFundingBanner />
      <WalletBalance />
      <QuickActions />
      <RecentTransactions />
      <SpendingChart />
    </div>
  );
}
