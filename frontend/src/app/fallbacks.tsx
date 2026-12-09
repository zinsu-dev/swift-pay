import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '@/features/auth/useAuth';
import { Button } from '@/components/ui';

/** 403 — signed in, but lacking the required role. */
export function ForbiddenPage(): React.JSX.Element {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 text-center">
        <span className="mx-auto flex size-12 items-center justify-center rounded-full bg-danger/10">
          <ShieldAlert aria-hidden size={24} className="text-danger" />
        </span>
        <h1 className="mt-3 text-xl font-bold text-text">Access denied (403)</h1>
        <p className="mt-1 text-sm text-text-secondary">You don&apos;t have permission to view this page.</p>
        <Link to="/dashboard" className="mt-5 block">
          <Button variant="secondary" className="w-full">
            Back to dashboard
          </Button>
        </Link>
      </div>
    </main>
  );
}

/** 404 — no route matched. */
export function NotFoundPage(): React.JSX.Element {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm rounded-xl border border-border bg-surface p-6 text-center">
        <p className="text-4xl font-extrabold text-text">404</p>
        <p className="mt-1 text-sm text-text-secondary">This page doesn&apos;t exist or was moved.</p>
        <Link to="/dashboard" className="mt-5 block">
          <Button variant="secondary" className="w-full">
            Back to dashboard
          </Button>
        </Link>
      </div>
    </main>
  );
}

/** Placeholder for the Section 4 wallet dashboard. */
export function DashboardPlaceholder(): React.JSX.Element {
  const { user } = useAuth();
  return (
    <main className="mx-auto w-full max-w-3xl bg-background p-4 md:p-6">
      <h1 className="text-2xl font-extrabold text-text">Dashboard</h1>
      <p className="mt-1 text-sm text-text-secondary">
        Welcome{user ? `, ${user.name}` : ''}. The wallet overview lands here in Section 4.
      </p>
    </main>
  );
}

/** Placeholder for the Section 7 admin console. */
export function AdminPlaceholder(): React.JSX.Element {
  return (
    <main className="mx-auto w-full max-w-3xl bg-background p-4 md:p-6">
      <h1 className="text-2xl font-extrabold text-text">Admin</h1>
      <p className="mt-1 text-sm text-text-secondary">User management lands here in Section 7.</p>
    </main>
  );
}
