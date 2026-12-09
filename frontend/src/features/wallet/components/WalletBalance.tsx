import { useEffect, useState } from 'react';
import { BalanceCard, Skeleton } from '@/components/ui';
import { useAuth } from '@/features/auth/useAuth';
import { useWallet } from '@/features/wallet/hooks';

const HIDDEN_KEY = 'swiftpay-balance-hidden';

/**
 * Balance block: skeleton while loading, BalanceCard on success.
 * The hide/show preference persists in localStorage (preference only —
 * never financial data). Errors are handled by the parent query boundary;
 * this block renders null on error so sibling blocks stay visible.
 */
export function WalletBalance(): React.JSX.Element | null {
  const { user } = useAuth();
  const wallet = useWallet();
  const [hidden, setHidden] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(HIDDEN_KEY) === '1';
  });

  useEffect(() => {
    window.localStorage.setItem(HIDDEN_KEY, hidden ? '1' : '0');
  }, [hidden]);

  if (wallet.isPending) {
    return <Skeleton variant="card" aria-label="Loading balance" />;
  }
  if (wallet.isError || !wallet.data) return null;

  return (
    <BalanceCard
      kobo={wallet.data.balance}
      accountName={user?.name ?? 'Wallet'}
      visible={!hidden}
      onVisibilityChange={(visible) => setHidden(!visible)}
    />
  );
}
