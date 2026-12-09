import { http } from './http';
import type { SpendingPoint, SpendingRange, Transaction, Wallet } from '@/types';

/** GET /wallet — current balance in kobo. */
export async function getWallet(): Promise<Wallet> {
  const res = await http.get<Wallet>('/wallet');
  return res.data;
}

/** GET /wallet/transactions/recent — newest first. */
export async function getRecentTransactions(limit = 5): Promise<Transaction[]> {
  const res = await http.get<Transaction[]>('/wallet/transactions/recent', { params: { limit } });
  return res.data;
}

/** GET /wallet/spending/summary — per-day credit/debit buckets in kobo. */
export async function getSpendingSummary(range: SpendingRange): Promise<SpendingPoint[]> {
  const res = await http.get<SpendingPoint[]>('/wallet/spending/summary', { params: { range } });
  return res.data;
}
