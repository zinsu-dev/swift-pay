import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuthStore } from './authStore';
import { useLogout } from './useLogout';

const ACTIVITY_EVENTS = ['mousedown', 'keydown', 'touchstart', 'click'] as const;

/** Seconds of warning before the idle timer fires. */
export const IDLE_WARNING_SECONDS = 30;

export interface IdleWarning {
  /** True while the "you'll be logged out soon" dialog should show. */
  showWarning: boolean;
  /** Seconds remaining until automatic logout (ticks while warning shows). */
  secondsLeft: number;
  /** Dismiss the warning and restart the inactivity clock. */
  staySignedIn: () => void;
  /** Log out immediately. */
  logOutNow: () => void;
}

/**
 * Auto logout after inactivity (default 15 minutes). Shows a warning dialog
 * IDLE_WARNING_SECONDS before firing so the user can stay signed in.
 * Timer resets on user activity (except interaction inside the warning
 * dialog itself, which requires the explicit button); only armed while
 * authenticated.
 */
export function useInactivityLogout(minutes = 15): IdleWarning {
  const status = useAuthStore((state) => state.status);
  const { mutate: logout } = useLogout();
  const [showWarning, setShowWarning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(IDLE_WARNING_SECONDS);
  const [generation, setGeneration] = useState(0);
  const logoutRef = useRef(logout);
  logoutRef.current = logout;

  const staySignedIn = useCallback((): void => {
    setGeneration((g) => g + 1);
  }, []);

  const logOutNow = useCallback((): void => {
    setShowWarning(false);
    logoutRef.current();
  }, []);

  useEffect(() => {
    if (status !== 'authenticated') {
      setShowWarning(false);
      return;
    }

    const idleMs = minutes * 60_000;
    const warningMs = Math.max(0, idleMs - IDLE_WARNING_SECONDS * 1000);
    let timers: Array<ReturnType<typeof setTimeout>> = [];
    let countdown: ReturnType<typeof setInterval> | undefined;

    const clearAll = (): void => {
      timers.forEach(clearTimeout);
      timers = [];
      if (countdown !== undefined) clearInterval(countdown);
      countdown = undefined;
    };

    const arm = (): void => {
      clearAll();
      setShowWarning(false);
      setSecondsLeft(IDLE_WARNING_SECONDS);
      timers.push(
        setTimeout(() => {
          setShowWarning(true);
          const startedAt = Date.now();
          countdown = setInterval(() => {
            const left = Math.max(0, IDLE_WARNING_SECONDS - Math.floor((Date.now() - startedAt) / 1000));
            setSecondsLeft(left);
            if (left <= 0 && countdown !== undefined) clearInterval(countdown);
          }, 1000);
        }, warningMs),
      );
      timers.push(
        setTimeout(() => {
          logoutRef.current();
        }, idleMs),
      );
    };

    const onActivity = (event: Event): void => {
      if (event.target instanceof HTMLElement && event.target.closest('[role="dialog"]')) return;
      arm();
    };

    ACTIVITY_EVENTS.forEach((event) => window.addEventListener(event, onActivity, { passive: true }));
    arm();

    return () => {
      clearAll();
      ACTIVITY_EVENTS.forEach((event) => window.removeEventListener(event, onActivity));
    };
  }, [status, minutes, generation]);

  return { showWarning, secondsLeft, staySignedIn, logOutNow };
}
