import { http } from './http';
import type { Paginated, Transaction, TransactionStatus, TransactionType } from '@/types';

export interface TransactionQuery {
  type?: TransactionType;
  status?: TransactionStatus;
  /** yyyy-mm-dd, inclusive. */
  from?: string;
  /** yyyy-mm-dd, inclusive. */
  to?: string;
  /** Matches reference or counterparty. */
  search?: string;
  page: number;
  pageSize: number;
}

/** GET /wallet/transactions — filtered, paginated list. */
export async function getTransactions(query: TransactionQuery): Promise<Paginated<Transaction>> {
  const res = await http.get<Paginated<Transaction>>('/wallet/transactions', { params: query });
  return res.data;
}

/** GET /wallet/transactions/:id — by id or reference. */
export async function getTransaction(idOrReference: string): Promise<Transaction> {
  const res = await http.get<Transaction>(`/wallet/transactions/${encodeURIComponent(idOrReference)}`);
  return res.data;
}
