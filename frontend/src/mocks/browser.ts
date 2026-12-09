import { setupWorker } from 'msw/browser';
import { authHandlers } from './handlers';
import { walletHandlers } from './wallet';

/** DEV ONLY — start the mock backend (no real network for /auth/*, /wallet/*). */
export async function startMocks(): Promise<void> {
  const worker = setupWorker(...authHandlers, ...walletHandlers);
  await worker.start({ onUnhandledRequest: 'bypass' });
}
