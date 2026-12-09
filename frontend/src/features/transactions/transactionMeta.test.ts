import { describe, expect, it } from 'vitest';
import { describeTransaction, getTotalDebited, getTransactionMeta } from './transactionMeta';
import type { Transaction } from '@/types';

function makeTxn(overrides: Partial<Transaction> = {}): Transaction {
  return {
    id: 'tx-1',
    reference: 'SWP-88231',
    type: 'transfer',
    direction: 'debit',
    status: 'success',
    amount: 2500000,
    fee: 2500,
    createdAt: '2026-12-08T09:12:00.000Z',
    ...overrides,
  };
}

describe('getTransactionMeta', () => {
  it('maps type + direction to label, icon, and sign', () => {
    expect(getTransactionMeta('transfer', 'debit').label).toBe('Sent');
    expect(getTransactionMeta('transfer', 'debit').sign).toBe('−');
    expect(getTransactionMeta('fund', 'credit').label).toBe('Wallet funding');
    expect(getTransactionMeta('fund', 'credit').sign).toBe('+');
    expect(getTransactionMeta('withdrawal', 'debit').label).toBe('Withdrawal');
  });
});

describe('describeTransaction', () => {
  it('prefers counterparty, then narration, then reference', () => {
    expect(describeTransaction(makeTxn({ counterpartyName: 'Ada' })).title).toBe('Ada');
    expect(describeTransaction(makeTxn({ counterpartyName: undefined, narration: 'Note' })).title).toBe('Note');
    expect(describeTransaction(makeTxn({ counterpartyName: undefined, narration: undefined })).title).toBe('SWP-88231');
  });
});

describe('getTotalDebited', () => {
  it('adds amount + fee with integer math only', () => {
    expect(getTotalDebited({ amount: 2500000, fee: 2500 })).toBe(2502500);
    expect(getTotalDebited({ amount: 100000, fee: 0 })).toBe(100000);
    expect(Number.isInteger(getTotalDebited({ amount: 999, fee: 1 }))).toBe(true);
  });
});
