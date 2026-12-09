import { describe, expect, it } from 'vitest';
import { createInitialSendState, sendFlowReducer, type SendFlowState } from './useSendFlow';
import type { Recipient, Transaction } from '@/types';

let keyCounter = 0;
const deterministicKey = (): string => `key-${(keyCounter += 1)}`;

const RECIPIENT_A: Recipient = { id: 'r-ada', name: 'Adaeze Okafor', maskedEmail: 'a***@example.com' };
const RECIPIENT_B: Recipient = { id: 'r-tunde', name: 'Tunde Bakare', maskedEmail: 't***@example.com' };

const RESULT: Transaction = {
  id: 'tx-new-1',
  reference: 'SWP-91001',
  type: 'transfer',
  direction: 'debit',
  status: 'success',
  amount: 2_500_000,
  fee: 2_500,
  counterpartyName: 'Adaeze Okafor',
  createdAt: '2026-12-09T10:00:00.000Z',
};

function fresh(): SendFlowState {
  keyCounter = 0;
  return createInitialSendState(deterministicKey);
}

describe('sendFlowReducer transitions', () => {
  it('walks recipient -> amount -> confirm and preserves entered data on Back', () => {
    let state = fresh();
    state = sendFlowReducer(state, { type: 'SELECT_RECIPIENT', recipient: RECIPIENT_A });
    expect(state.step).toBe('amount');
    expect(state.recipient).toEqual(RECIPIENT_A);

    state = sendFlowReducer(state, { type: 'SET_AMOUNT', amountKobo: 2_500_000, narration: 'Lunch' });
    expect(state.step).toBe('confirm');
    expect(state.amountKobo).toBe(2_500_000);

    state = sendFlowReducer(state, { type: 'GO_BACK' });
    expect(state.step).toBe('amount');
    expect(state.amountKobo).toBe(2_500_000);
    expect(state.recipient).toEqual(RECIPIENT_A);

    state = sendFlowReducer(state, { type: 'GO_BACK' });
    expect(state.step).toBe('recipient');
    expect(state.recipient).toEqual(RECIPIENT_A);
  });

  it('ignores a second SUBMIT_START while submitting (double-submit guard)', () => {
    let state = fresh();
    state = sendFlowReducer(state, { type: 'SUBMIT_START' });
    expect(state.step).toBe('submitting');
    const key = state.idempotencyKey;

    const again = sendFlowReducer(state, { type: 'SUBMIT_START' });
    expect(again).toBe(state);
    expect(again.idempotencyKey).toBe(key);
  });

  it('resolves success and mints a fresh key on RESET', () => {
    let state = fresh();
    const firstKey = state.idempotencyKey;
    state = sendFlowReducer(state, { type: 'SUBMIT_START' });
    state = sendFlowReducer(state, { type: 'SUBMIT_SUCCESS', result: RESULT });
    expect(state.step).toBe('success');
    expect(state.result).toEqual(RESULT);

    state = sendFlowReducer(state, { type: 'RESET' });
    expect(state.step).toBe('recipient');
    expect(state.recipient).toBeNull();
    expect(state.idempotencyKey).not.toBe(firstKey);
  });
});

describe('idempotency key reuse / regeneration', () => {
  it('reuses the same key across retries of one attempt', () => {
    let state = fresh();
    const key = state.idempotencyKey;
    state = sendFlowReducer(state, { type: 'SELECT_RECIPIENT', recipient: RECIPIENT_A });
    state = sendFlowReducer(state, { type: 'SET_AMOUNT', amountKobo: 100_000, narration: '' });
    expect(state.idempotencyKey).toBe(key);

    state = sendFlowReducer(state, { type: 'SUBMIT_START' });
    state = sendFlowReducer(state, { type: 'SUBMIT_ERROR', error: { code: 'NETWORK_ERROR', message: 'Offline' } });
    expect(state.step).toBe('error');
    expect(state.idempotencyKey).toBe(key);

    state = sendFlowReducer(state, { type: 'SUBMIT_START' });
    expect(state.idempotencyKey).toBe(key);
  });

  it('regenerates the key when editing recipient or amount after an error', () => {
    let state = fresh();
    state = sendFlowReducer(state, { type: 'SELECT_RECIPIENT', recipient: RECIPIENT_A });
    state = sendFlowReducer(state, { type: 'SET_AMOUNT', amountKobo: 100_000, narration: '' });
    state = sendFlowReducer(state, { type: 'SUBMIT_START' });
    state = sendFlowReducer(state, { type: 'SUBMIT_ERROR', error: { code: 'NETWORK_ERROR', message: 'Offline' } });
    const staleKey = state.idempotencyKey;

    state = sendFlowReducer(state, { type: 'SET_AMOUNT', amountKobo: 90_000, narration: '' });
    expect(state.idempotencyKey).not.toBe(staleKey);
    expect(state.error).toBeNull();

    state = sendFlowReducer(state, { type: 'SUBMIT_START' });
    state = sendFlowReducer(state, { type: 'SUBMIT_ERROR', error: { code: 'RATE_LIMITED', message: 'Slow down' } });
    const secondKey = state.idempotencyKey;
    state = sendFlowReducer(state, { type: 'SELECT_RECIPIENT', recipient: RECIPIENT_B });
    expect(state.idempotencyKey).not.toBe(secondKey);
    expect(state.recipient).toEqual(RECIPIENT_B);
  });

  it('does not regenerate the key when navigating without edits', () => {
    let state = fresh();
    const key = state.idempotencyKey;
    state = sendFlowReducer(state, { type: 'SELECT_RECIPIENT', recipient: RECIPIENT_A });
    state = sendFlowReducer(state, { type: 'GO_BACK' });
    expect(state.idempotencyKey).toBe(key);
    state = sendFlowReducer(state, { type: 'SELECT_RECIPIENT', recipient: RECIPIENT_A });
    expect(state.idempotencyKey).toBe(key);
  });
});

describe('PIN failure handling', () => {
  it('stays on the PIN step, clears the PIN, and locks out after 3 attempts', () => {
    let state = fresh();
    state = sendFlowReducer(state, { type: 'PIN_CHANGE', pin: '0000' });
    const err = { code: 'INVALID_PIN', message: 'Wrong PIN' };

    state = sendFlowReducer(state, { type: 'PIN_FAILED', error: err });
    expect(state.step).toBe('pin');
    expect(state.pin).toBe('');
    expect(state.pinAttempts).toBe(1);
    expect(state.pinLockedUntil).toBeNull();

    state = sendFlowReducer(state, { type: 'PIN_FAILED', error: err });
    state = sendFlowReducer(state, { type: 'PIN_FAILED', error: err });
    expect(state.pinAttempts).toBe(3);
    expect(state.pinLockedUntil).not.toBeNull();
    expect((state.pinLockedUntil as number) > Date.now()).toBe(true);
  });
});
