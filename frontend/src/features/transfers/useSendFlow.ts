import { useReducer } from 'react';
import { PIN_LOCKOUT_MS, PIN_MAX_ATTEMPTS } from './config';
import { newIdempotencyKey } from '@/lib/idempotency';
import type { ApiError } from '@/types';
import type { Recipient, Transaction } from '@/types';

export type SendStep = 'recipient' | 'amount' | 'confirm' | 'pin' | 'submitting' | 'success' | 'error';

export interface SendFlowState {
  step: SendStep;
  recipient: Recipient | null;
  amountKobo: number | null;
  narration: string;
  pin: string;
  pinAttempts: number;
  /** Epoch ms until which the PIN UI stays locked, or null. */
  pinLockedUntil: number | null;
  /** Generated once per attempt; reused across retries of the same attempt. */
  idempotencyKey: string;
  result: Transaction | null;
  error: ApiError | null;
  /** Epoch ms when the current submit started (drives the slow notice). */
  submittedAt: number | null;
}

export type SendFlowAction =
  | { type: 'SELECT_RECIPIENT'; recipient: Recipient }
  | { type: 'CLEAR_RECIPIENT' }
  | { type: 'SET_AMOUNT'; amountKobo: number; narration: string }
  | { type: 'SET_STEP'; step: 'recipient' | 'amount' | 'confirm' | 'pin' }
  | { type: 'GO_BACK' }
  | { type: 'SUBMIT_START' }
  | { type: 'SUBMIT_SUCCESS'; result: Transaction }
  | { type: 'SUBMIT_ERROR'; error: ApiError }
  | { type: 'PIN_CHANGE'; pin: string }
  | { type: 'PIN_FAILED'; error: ApiError }
  | { type: 'RESET' };

/** Key factory is injectable so tests stay deterministic. */
export function createInitialSendState(generateKey: () => string = newIdempotencyKey): SendFlowState {
  return {
    step: 'recipient',
    recipient: null,
    amountKobo: null,
    narration: '',
    pin: '',
    pinAttempts: 0,
    pinLockedUntil: null,
    idempotencyKey: generateKey(),
    result: null,
    error: null,
    submittedAt: null,
  };
}

/**
 * Send-money reducer. Key rules (the money-safety core):
 * - the key is created once per flow and reused for every retry;
 * - editing recipient/amount after an error starts a NEW attempt (new key);
 * - a successful transfer always ends the attempt (RESET mints a new key);
 * - SUBMIT_START while already submitting/succeeded is ignored, so double
 *   clicks and repeated Enter presses can never send twice.
 */
export function sendFlowReducer(state: SendFlowState, action: SendFlowAction): SendFlowState {
  switch (action.type) {
    case 'SELECT_RECIPIENT':
      return {
        ...state,
        recipient: action.recipient,
        step: 'amount',
        ...(state.error !== null ? { error: null, idempotencyKey: newIdempotencyKey() } : {}),
      };
    case 'CLEAR_RECIPIENT':
      return { ...state, recipient: null, step: 'recipient' };
    case 'SET_AMOUNT':
      return {
        ...state,
        amountKobo: action.amountKobo,
        narration: action.narration,
        step: 'confirm',
        ...(state.error !== null ? { error: null, idempotencyKey: newIdempotencyKey() } : {}),
      };
    case 'SET_STEP':
      return { ...state, step: action.step };
    case 'GO_BACK': {
      if (state.step === 'confirm') return { ...state, step: 'amount' };
      if (state.step === 'pin') return { ...state, step: 'confirm' };
      if (state.step === 'amount') return { ...state, step: 'recipient' };
      if (state.step === 'error') return { ...state, step: 'confirm' };
      return state;
    }
    case 'SUBMIT_START': {
      if (state.step === 'submitting' || state.step === 'success') return state;
      return { ...state, step: 'submitting', error: null, submittedAt: Date.now() };
    }
    case 'SUBMIT_SUCCESS':
      return { ...state, step: 'success', result: action.result, error: null, pin: '' };
    case 'SUBMIT_ERROR': {
      if (action.error.code === 'INVALID_PIN') {
        const attempts = state.pinAttempts + 1;
        return {
          ...state,
          step: 'pin',
          error: action.error,
          pin: '',
          pinAttempts: attempts,
          pinLockedUntil: attempts >= PIN_MAX_ATTEMPTS ? Date.now() + PIN_LOCKOUT_MS : state.pinLockedUntil,
        };
      }
      return { ...state, step: 'error', error: action.error };
    }
    case 'PIN_CHANGE':
      return { ...state, pin: action.pin };
    case 'PIN_FAILED': {
      const attempts = state.pinAttempts + 1;
      return {
        ...state,
        error: action.error,
        pin: '',
        pinAttempts: attempts,
        pinLockedUntil: attempts >= PIN_MAX_ATTEMPTS ? Date.now() + PIN_LOCKOUT_MS : state.pinLockedUntil,
      };
    }
    case 'RESET':
      return createInitialSendState();
    default:
      return state;
  }
}

export interface SendFlow {
  state: SendFlowState;
  selectRecipient: (recipient: Recipient) => void;
  clearRecipient: () => void;
  setAmount: (amountKobo: number, narration: string) => void;
  goToStep: (step: 'recipient' | 'amount' | 'confirm' | 'pin') => void;
  goBack: () => void;
  /** Returns false when a submit is already in flight (double-submit guard). */
  beginSubmit: () => boolean;
  succeed: (result: Transaction) => void;
  fail: (error: ApiError) => void;
  setPin: (pin: string) => void;
  failPin: (error: ApiError) => void;
  reset: () => void;
}

/** Step + form data for the send flow, kept in one reducer. Nothing sensitive leaves it. */
export function useSendFlow(): SendFlow {
  const [state, dispatch] = useReducer(sendFlowReducer, undefined, () => createInitialSendState());

  return {
    state,
    selectRecipient: (recipient) => dispatch({ type: 'SELECT_RECIPIENT', recipient }),
    clearRecipient: () => dispatch({ type: 'CLEAR_RECIPIENT' }),
    setAmount: (amountKobo, narration) => dispatch({ type: 'SET_AMOUNT', amountKobo, narration }),
    goToStep: (step) => dispatch({ type: 'SET_STEP', step }),
    goBack: () => dispatch({ type: 'GO_BACK' }),
    beginSubmit: () => {
      if (state.step === 'submitting' || state.step === 'success') return false;
      dispatch({ type: 'SUBMIT_START' });
      return true;
    },
    succeed: (result) => dispatch({ type: 'SUBMIT_SUCCESS', result }),
    fail: (error) => dispatch({ type: 'SUBMIT_ERROR', error }),
    setPin: (pin) => dispatch({ type: 'PIN_CHANGE', pin }),
    failPin: (error) => dispatch({ type: 'PIN_FAILED', error }),
    reset: () => dispatch({ type: 'RESET' }),
  };
}
