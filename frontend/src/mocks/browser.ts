import { setupWorker } from 'msw/browser';
import { adminHandlers } from './admin';
import { authHandlers } from './handlers';
import { fundingHandlers } from './funding';
import { transactionHandlers } from './transactions';
import { transferHandlers } from './transfers';
import { walletHandlers } from './wallet';

/** DEV ONLY — start the mock backend (no real network for /auth/*, /wallet/*). */
export async function startMocks(): Promise<void> {
  const worker = setupWorker(...authHandlers, ...walletHandlers, ...transactionHandlers, ...transferHandlers, ...fundingHandlers, ...adminHandlers);
  await worker.start({ onUnhandledRequest: 'bypass' });
}
