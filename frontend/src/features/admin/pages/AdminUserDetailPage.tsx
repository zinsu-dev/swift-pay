import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Lock, LockOpen } from 'lucide-react';
import { Avatar, Button, ConfirmDialog, ErrorState, Skeleton, StatusBadge } from '@/components/ui';
import { PageHeader } from '@/components/layout/PageHeader';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { useToast } from '@/components/ui/Toast';
import { formatDateShort, formatDateTime } from '@/lib/date';
import { formatNaira } from '@/lib/money';
import { useAuth } from '@/features/auth/useAuth';
import { useAdminUser, useFreezeUser, useUnfreezeUser } from '../hooks';
import { AdminSubNav } from '../components/AdminSubNav';
import { FreezeDialog } from '../components/FreezeDialog';
import { getTransactionMeta } from '@/features/transactions/transactionMeta';
import type { ApiError } from '@/types';

function toStatusBadge(status: string): { tone: 'success' | 'pending' | 'failed'; label: string } {
  if (status === 'active') return { tone: 'success', label: 'Active' };
  if (status === 'pending') return { tone: 'pending', label: 'Pending KYC' };
  return { tone: 'failed', label: 'Frozen' };
}

/** Admin user detail: profile, wallet, recent activity, freeze controls. */
export function AdminUserDetailPage(): React.JSX.Element {
  useDocumentTitle('User detail');
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const { success, error: showError } = useToast();
  const detail = useAdminUser(id);
  const freeze = useFreezeUser();
  const unfreeze = useUnfreezeUser();

  const [freezeOpen, setFreezeOpen] = useState(false);
  const [freezeServerError, setFreezeServerError] = useState<string | null>(null);
  const [unfreezeOpen, setUnfreezeOpen] = useState(false);

  const user = detail.data;
  const isSelf = !!currentUser && !!user && currentUser.id === user.id;
  const isOtherAdmin = !!user && user.role === 'admin' && !isSelf;
  const freezeBlocked = isSelf || isOtherAdmin;
  const freezeBlockedReason = isSelf
    ? 'You cannot freeze your own account.'
    : 'Admin accounts cannot be frozen from here.';

  const handleFreeze = (reason: string): void => {
    if (!user) return;
    setFreezeServerError(null);
    freeze.mutate(
      { id: user.id, reason },
      {
        onSuccess: (updated) => {
          setFreezeOpen(false);
          success({ title: 'Account frozen', description: `${updated.name} can no longer transact.` });
        },
        onError: (apiError: ApiError) => setFreezeServerError(apiError.message),
      },
    );
  };

  const handleUnfreeze = (): void => {
    if (!user) return;
    unfreeze.mutate(user.id, {
      onSuccess: (updated) => {
        setUnfreezeOpen(false);
        success({ title: 'Account unfrozen', description: `${updated.name} can transact again.` });
      },
      onError: (apiError: ApiError) => {
        setUnfreezeOpen(false);
        showError({ title: 'Could not unfreeze', description: apiError.message });
      },
    });
  };

  const badge = user ? toStatusBadge(user.status) : null;

  return (
    <div className="space-y-4">
      <PageHeader
        title="User detail"
        action={
          <Button variant="ghost" size="sm" onClick={() => navigate('/admin/users')}>
            <ArrowLeft aria-hidden size={16} />
            All users
          </Button>
        }
      />
      <AdminSubNav />

      {detail.isPending && (
        <div role="status" aria-label="Loading user" className="space-y-2">
          <Skeleton variant="card" />
          <Skeleton variant="line" className="h-14" />
        </div>
      )}
      {detail.isError && (
        <ErrorState title="Couldn't load user" hint="Check the link and try again." onRetry={() => detail.refetch()} />
      )}

      {user && badge && (
        <>
          <section aria-label="Profile" className="rounded-xl border border-border bg-surface p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <Avatar name={user.name} size="lg" />
                <div className="min-w-0">
                  <h2 className="truncate text-lg font-bold text-text">{user.name}</h2>
                  <p className="truncate text-sm text-text-secondary">{user.email}</p>
                  <p className="mt-0.5 text-xs text-text-muted">
                    Joined {formatDateShort(user.createdAt)}
                    {user.lastLoginAt ? ` · Last seen ${formatDateShort(user.lastLoginAt)}` : ' · Never signed in'}
                  </p>
                </div>
              </div>
              <StatusBadge status={badge.tone} label={badge.label} />
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-background p-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">Wallet balance</dt>
                <dd className="money mt-1 text-lg font-extrabold text-text">{formatNaira(user.walletBalance)}</dd>
              </div>
              <div className="rounded-lg bg-background p-3">
                <dt className="text-xs font-medium uppercase tracking-wide text-text-secondary">Role</dt>
                <dd className="mt-1 text-lg font-extrabold capitalize text-text">{user.role}</dd>
              </div>
            </dl>

            {user.status === 'frozen' && (
              <p className="mt-3 rounded-md bg-danger/10 px-3 py-2 text-sm text-text">
                Frozen{user.frozenBy ? ` by ${user.frozenBy}` : ''}
                {user.frozenAt ? ` on ${formatDateTime(user.frozenAt)}` : ''}.
                {user.frozenReason ? ` Reason: ${user.frozenReason}` : ''}
              </p>
            )}

            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              {user.status === 'frozen' ? (
                <Button variant="secondary" loading={unfreeze.isPending} onClick={() => setUnfreezeOpen(true)}>
                  <LockOpen aria-hidden size={16} />
                  Unfreeze account
                </Button>
              ) : (
                <div>
                  <Button
                    variant="danger"
                    disabled={freezeBlocked}
                    title={freezeBlocked ? freezeBlockedReason : undefined}
                    aria-describedby={freezeBlocked ? 'freeze-blocked-reason' : undefined}
                    onClick={() => {
                      setFreezeServerError(null);
                      setFreezeOpen(true);
                    }}
                  >
                    <Lock aria-hidden size={16} />
                    Freeze account
                  </Button>
                  {freezeBlocked && (
                    <p id="freeze-blocked-reason" className="mt-1 text-xs text-text-secondary">
                      {freezeBlockedReason}
                    </p>
                  )}
                </div>
              )}
            </div>
          </section>

          <section aria-label="Recent transactions">
            <h2 className="mb-2 px-1 text-base font-bold text-text">Recent transactions</h2>
            {user.recentTransactions.length === 0 ? (
              <p className="rounded-xl border border-border bg-surface px-4 py-8 text-center text-sm text-text-secondary">
                No transactions yet for this user.
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-xl border border-border bg-surface px-2">
                {user.recentTransactions.map((txn) => {
                  const meta = getTransactionMeta(txn.type, txn.direction);
                  return (
                    <li key={txn.id} className="flex items-center gap-3 px-2 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-text">
                          {txn.counterpartyName ?? txn.narration ?? txn.reference}
                        </span>
                        <span className="block text-xs text-text-muted">
                          {formatDateShort(txn.createdAt)} · {meta.label}
                        </span>
                      </span>
                      <span className={`money shrink-0 text-sm font-bold ${txn.direction === 'credit' ? 'text-success' : 'text-text'}`}>
                        {meta.sign}{formatNaira(txn.amount)}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}

      <FreezeDialog
        open={freezeOpen}
        onOpenChange={setFreezeOpen}
        user={user ?? null}
        submitting={freeze.isPending}
        serverError={freezeServerError}
        onConfirm={handleFreeze}
      />
      <ConfirmDialog
        open={unfreezeOpen}
        onOpenChange={setUnfreezeOpen}
        title="Unfreeze this account?"
        message={user ? `${user.name} will be able to transact again immediately.` : ''}
        confirmLabel="Unfreeze account"
        loading={unfreeze.isPending}
        onConfirm={handleUnfreeze}
      />
      <p className="sr-only">
        <Link to="/admin/users">Back to users</Link>
      </p>
    </div>
  );
}
