import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { ForbiddenPage } from './fallbacks';
import { Splash } from './Splash';
import { useAuth } from '@/features/auth/useAuth';
import type { Role } from '@/types/auth';

function useReturnToParam(): string {
  const location = useLocation();
  return `${location.pathname}${location.search}`;
}

/** Blocks unauthenticated users; preserves the destination in ?returnTo=. */
export function RequireAuth({ children }: { children: ReactNode }): React.JSX.Element {
  const { status } = useAuth();
  const returnTo = useReturnToParam();

  if (status === 'loading') return <Splash />;
  if (status !== 'authenticated') {
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }
  return <>{children}</>;
}

/** Blocks non-admins with a 403 page (unauthenticated users go to login). */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }): React.JSX.Element {
  const { status, user } = useAuth();
  const returnTo = useReturnToParam();

  if (status === 'loading') return <Splash />;
  if (status !== 'authenticated' || !user) {
    return <Navigate to={`/login?returnTo=${encodeURIComponent(returnTo)}`} replace />;
  }
  if (user.role !== role) return <ForbiddenPage />;
  return <>{children}</>;
}

/** Keeps signed-in users away from login/register. */
export function GuestOnly({ children }: { children: ReactNode }): React.JSX.Element {
  const { status } = useAuth();

  if (status === 'loading') return <Splash />;
  if (status === 'authenticated') return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
