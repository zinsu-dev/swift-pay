import { http } from './http';
import type {
  AdminStats,
  AdminTransaction,
  AdminTransactionQuery,
  AdminUser,
  AdminUserDetail,
  AdminUserQuery,
} from '@/types';
import type { Paginated } from '@/types';

/** GET /admin/stats — headline platform numbers. */
export async function getAdminStats(): Promise<AdminStats> {
  const res = await http.get<AdminStats>('/admin/stats');
  return res.data;
}

/** GET /admin/users — filtered, paginated user directory. */
export async function getAdminUsers(query: AdminUserQuery): Promise<Paginated<AdminUser>> {
  const res = await http.get<Paginated<AdminUser>>('/admin/users', {
    params: {
      ...(query.search ? { search: query.search } : {}),
      ...(query.status && query.status !== 'all' ? { status: query.status } : {}),
      page: query.page,
      pageSize: query.pageSize,
    },
  });
  return res.data;
}

/** GET /admin/users/:id — profile plus recent transactions. */
export async function getAdminUser(id: string): Promise<AdminUserDetail> {
  const res = await http.get<AdminUserDetail>(`/admin/users/${encodeURIComponent(id)}`);
  return res.data;
}

/**
 * POST /admin/users/:id/freeze — freezes with a mandatory reason.
 * No optimistic update: callers wait for the server, then invalidate.
 */
export async function freezeUser(id: string, reason: string): Promise<AdminUser> {
  const res = await http.post<AdminUser>(`/admin/users/${encodeURIComponent(id)}/freeze`, { reason });
  return res.data;
}

/** POST /admin/users/:id/unfreeze — restores a frozen account. */
export async function unfreezeUser(id: string): Promise<AdminUser> {
  const res = await http.post<AdminUser>(`/admin/users/${encodeURIComponent(id)}/unfreeze`);
  return res.data;
}

/** GET /admin/transactions — filtered, paginated platform-wide ledger. */
export async function getAdminTransactions(query: AdminTransactionQuery): Promise<Paginated<AdminTransaction>> {
  const res = await http.get<Paginated<AdminTransaction>>('/admin/transactions', {
    params: {
      ...(query.status && query.status !== 'all' ? { status: query.status } : {}),
      ...(query.type && query.type !== 'all' ? { type: query.type } : {}),
      ...(query.flagged ? { flagged: 'true' } : {}),
      ...(query.from ? { from: query.from } : {}),
      ...(query.to ? { to: query.to } : {}),
      ...(query.search ? { search: query.search } : {}),
      page: query.page,
      pageSize: query.pageSize,
    },
  });
  return res.data;
}

/** POST /admin/transactions/:id/flag — flags with a mandatory reason. */
export async function flagTransaction(id: string, reason: string): Promise<AdminTransaction> {
  const res = await http.post<AdminTransaction>(`/admin/transactions/${encodeURIComponent(id)}/flag`, { reason });
  return res.data;
}

/** POST /admin/transactions/:id/unflag — clears a flag. */
export async function unflagTransaction(id: string): Promise<AdminTransaction> {
  const res = await http.post<AdminTransaction>(`/admin/transactions/${encodeURIComponent(id)}/unflag`);
  return res.data;
}
