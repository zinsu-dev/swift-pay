import { useEffect, useRef } from 'react';
import { WifiOff } from 'lucide-react';
import { queryClient } from '@/app/queryClient';
import { useOnlineStatus } from '@/hooks/useOnlineStatus';

/** Offline banner: shows when the device loses connectivity, hides (and refetches) when it returns. */
export function OfflineBanner(): React.JSX.Element | null {
  const online = useOnlineStatus();
  const wasOnline = useRef(online);

  useEffect(() => {
    // Refetch stale data when connectivity returns (not on first mount).
    if (online && !wasOnline.current) {
      void queryClient.invalidateQueries();
    }
    wasOnline.current = online;
  }, [online]);

  if (online) return null;
  return (
    <div role="alert" className="flex items-center justify-center gap-2 bg-danger px-4 py-2 text-center text-sm font-semibold text-white">
      <WifiOff aria-hidden size={16} />
      You&apos;re offline. Changes will sync when you reconnect.
    </div>
  );
}
