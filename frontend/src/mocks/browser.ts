import { setupWorker } from 'msw/browser';
import { authHandlers } from './handlers';
import { transactionHandlers } from './transactions';
import { walletHandlers } from './wallet';

/** DEV ONLY — start the mock backend (no real network for /auth/*, /wallet/*). */
export async function startMocks(): Promise<void> {
  const worker = setupWorker(...authHandlers, ...walletHandlers, ...transactionHandlers);
  await worker.start({ onUnhandledRequest: 'bypass' });
}
