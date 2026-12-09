import { Outlet } from 'react-router-dom';
import { BottomNav } from './BottomNav';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

/**
 * Authenticated app shell: desktop sidebar, mobile topbar + bottom nav,
 * stable content column so routes switch without layout shift.
 */
export function AppLayout(): React.JSX.Element {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-4 md:px-6 md:pb-10 md:pt-6">
          <Outlet />
        </main>
      </div>
      <BottomNav />
    </div>
  );
}
