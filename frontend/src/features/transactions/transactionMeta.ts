import { ArrowDownLeft, ArrowUpRight, type LucideIcon } from 'lucide-react';
import type { Transaction, TransactionDirection, TransactionType } from '@/types';

export interface TransactionMeta {
  /** Human label, e.g. "Wallet funding", "Sent". */
  label: string;
  icon: LucideIcon;
  /** "+" for credits, "−" for debits. */
  sign: '+' | '−';
}

const META: Record<string, TransactionMeta> = {
  'fund:credit': { label: 'Wallet funding', icon: ArrowDownLeft, sign: '+' },
  'transfer:credit': { label: 'Received', icon: ArrowDownLeft, sign: '+' },
  'transfer:debit': { label: 'Sent', icon: ArrowUpRight, sign: '−' },
  'withdrawal:debit': { label: 'Withdrawal', icon: ArrowUpRight, sign: '−' },
  'withdrawal:credit': { label: 'Withdrawal reversal', icon: ArrowDownLeft, sign: '+' },
  'fund:debit': { label: 'Wallet debit', icon: ArrowUpRight, sign: '−' },
};

/** Single config mapping type + direction to icon, label, and sign. */
export function getTransactionMeta(type: TransactionType, direction: TransactionDirection): TransactionMeta {
  return META[`${type}:${direction}`] ?? { label: 'Transaction', icon: direction === 'credit' ? ArrowDownLeft : ArrowUpRight, sign: direction === 'credit' ? '+' : '−' };
}

/** Display title + category for a transaction (counterparty → narration → reference). */
export function describeTransaction(txn: Transaction): { title: string; category: string } {
  return {
    title: txn.counterpartyName ?? txn.narration ?? txn.reference,
    category: getTransactionMeta(txn.type, txn.direction).label,
  };
}

/** Total debited = amount + fee using integer addition only. */
export function getTotalDebited(txn: Pick<Transaction, 'amount' | 'fee'>): number {
  return txn.amount + txn.fee;
}
