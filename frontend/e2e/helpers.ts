import type { Page } from '@playwright/test';

export const DEMO_USER = { email: 'demo@swiftpay.ng', password: 'Demo1234' };
export const DEMO_ADMIN = { email: 'admin@swiftpay.ng', password: 'Admin1234' };

/** Log in via the mock "Use demo account" button (fast path for most flows). */
export async function loginAsDemo(page: Page): Promise<void> {
  await page.goto('/login');
  await page.getByRole('button', { name: 'Use demo account' }).click();
  await page.waitForURL('**/dashboard');
}

/** Log in with explicit credentials (exercises the real form). */
export async function loginAs(page: Page, creds: { email: string; password: string } = DEMO_USER): Promise<void> {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(creds.email);
  await page.getByLabel('Password', { exact: true }).fill(creds.password);
  await page.getByRole('button', { name: /^log in$/i }).click();
  await page.waitForURL('**/dashboard');
}

/** Read a dev-only MSW counter exposed on window (mock builds only). */
export async function readMockCounter(page: Page, name: '__mswRefreshCalls' | '__mswTransferPosts'): Promise<number> {
  return page.evaluate((key) => {
    const value = (window as unknown as Record<string, unknown>)[key];
    return typeof value === 'number' ? value : 0;
  }, name);
}

/** Reset MSW counters between scenarios within a single page load. */
export async function resetMockCounters(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__mswRefreshCalls = 0;
    w.__mswTransferPosts = 0;
  });
}
