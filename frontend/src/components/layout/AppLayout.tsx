import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { OfflineBanner } from '@/components/OfflineBanner';
import { RouteFocus } from '@/components/RouteFocus';

/**
 * Authenticated app shell: desktop sidebar, mobile topbar + bottom nav,
 * stable content column so routes switch without layout shift.
 */
export function AppLayout(): React.JSX.Element {
  return (
    <div className="flex min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only z-[70] rounded-md bg-brand px-4 py-2 font-semibold text-brand-foreground focus:not-sr-only focus:absolute focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>
      <RouteFocus />
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <OfflineBanner />
        <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-4 outline-none md:px-6 md:pb-10 md:pt-6">
          <ErrorBoundary context="this page">
            <Outlet />
          </ErrorBoundary>
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
