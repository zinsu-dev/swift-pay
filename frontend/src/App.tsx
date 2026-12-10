import { AppRouter } from '@/app/router';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { IdleWarningDialog } from '@/components/IdleWarningDialog';
import { useBootstrapAuth } from '@/features/auth/useBootstrapAuth';
import { useInactivityLogout } from '@/features/auth/useInactivityLogout';
import { useLogout } from '@/features/auth/useLogout';

export default function App(): React.JSX.Element {
  useBootstrapAuth();
  const { showWarning, secondsLeft, staySignedIn, logOutNow } = useInactivityLogout();
  const { isPending: loggingOut } = useLogout();

  return (
    <ErrorBoundary context="the app">
      <AppRouter />
      <IdleWarningDialog
        open={showWarning}
        secondsLeft={secondsLeft}
        onStaySignedIn={staySignedIn}
        onLogOut={logOutNow}
        busy={loggingOut}
      />
    </ErrorBoundary>
  );
}
