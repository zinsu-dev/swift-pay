/** Shared low-level types. */
export type Theme = 'light' | 'dark';

export type { ApiError, Paginated } from './api';
export type { FundInitRequest, FundInitResponse } from './funding';
export type {
  AdminStats,
  AdminTransaction,
  AdminTransactionQuery,
  AdminTransactionStatusFilter,
  AdminTransactionTypeFilter,
  AdminUser,
  AdminUserDetail,
  AdminUserQuery,
  AdminUserStatus,
  AdminUserStatusFilter,
} from './admin';
export type {
  AuthResponse,
  AuthStatus,
  LoginRequest,
  RegisterRequest,
  Role,
  User,
  UserStatus,
  VerifyEmailResponse,
} from './auth';
export type { SpendingPoint, SpendingRange, Transaction, TransactionDirection, TransactionStatus, TransactionType } from './transaction';
export type { Recipient, TransferErrorCode, TransferRequest, TransferResult } from './transfer';
export { TRANSFER_ERROR_CODES } from './transfer';
export type { Wallet } from './wallet';
