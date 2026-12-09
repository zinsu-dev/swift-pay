import { useEffect } from 'react';
import { useAuthStore } from './authStore';
import { useLogout } from './useLogout';

const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'touchstart', 'click'] as const;

/**
 * Auto logout after inactivity (default 15 minutes). Timer resets on user
 * activity; only armed while authenticated.
 */
export function useInactivityLogout(minutes = 15): void {
  const status = useAuthStore((state) => state.status);
  const { mutate: logout } = useLogout();

  useEffect(() => {
    if (status !== 'authenticated') return;

    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = (): void => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => logout(), minutes * 60_000);
    };

    ACTIVITY_EVENTS.forEach((event) => window.addEventListener(event, arm, { passive: true }));
    arm();

    return () => {
      if (timer) clearTimeout(timer);
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, arm));
    };
  }, [status, minutes, logout]);
}
