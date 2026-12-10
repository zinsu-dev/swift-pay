import type { Role } from './auth';
import type { Transaction } from './transaction';

export type AdminUserStatus = 'active' | 'frozen' | 'pending';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: AdminUserStatus;
  /** Integer kobo. Display only via formatNaira. */
  walletBalance: number;
  /** ISO 8601 timestamp. */
  createdAt: string;
  /** ISO 8601 timestamp, null when never signed in. */
  lastLoginAt: string | null;
  /** Who froze the account (admin display name), if frozen. */
  frozenBy?: string;
  /** ISO 8601 timestamp of the freeze, if frozen. */
  frozenAt?: string;
  /** Admin-supplied reason for the freeze, if frozen. */
  frozenReason?: string;
}

export interface AdminUserDetail extends AdminUser {
  recentTransactions: AdminTransaction[];
}

export interface AdminTransaction extends Transaction {
  userId: string;
  userName: string;
  flagged: boolean;
  flagReason?: string;
  /** Admin display name that flagged it, if flagged. */
  flaggedBy?: string;
  /** ISO 8601 timestamp of the flag, if flagged. */
  flaggedAt?: string;
}

export interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  frozenUsers: number;
  /** Integer kobo of successful volume. Display only via formatNaira. */
  totalVolume: number;
  pendingCount: number;
  failedCount: number;
  flaggedCount: number;
}

export type AdminUserStatusFilter = 'all' | AdminUserStatus;
export type AdminTransactionStatusFilter = 'all' | Transaction['status'];
export type AdminTransactionTypeFilter = 'all' | Transaction['type'];

export interface AdminUserQuery {
  search?: string;
  status?: AdminUserStatusFilter;
  page: number;
  pageSize: number;
}

export interface AdminTransactionQuery {
  status?: AdminTransactionStatusFilter;
  type?: AdminTransactionTypeFilter;
  flagged?: boolean;
  from?: string;
  to?: string;
  search?: string;
  page: number;
  pageSize: number;
}
