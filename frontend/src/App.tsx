import { AppRouter } from '@/app/router';
import { useBootstrapAuth } from '@/features/auth/useBootstrapAuth';
import { useInactivityLogout } from '@/features/auth/useInactivityLogout';

export default function App(): React.JSX.Element {
  useBootstrapAuth();
  useInactivityLogout();
  return <AppRouter />;
}
