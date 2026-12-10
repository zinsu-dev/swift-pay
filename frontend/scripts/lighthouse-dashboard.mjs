/**
 * Runs Lighthouse (mobile) against the authenticated dashboard.
 *
 * Approach: launch system Chrome with remote debugging, log in once via
 * CDP (Playwright), then run Lighthouse against the same browser with
 * storage reset disabled so the mock session (localStorage, like a real
 * httpOnly cookie shared across tabs) survives into the audited tab.
 *
 * Usage: node scripts/lighthouse-dashboard.mjs
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 4174;
const BASE = `http://localhost:${PORT}`;
const CDP_PORT = 9333;

async function waitForServer(url, timeoutMs = 60_000) {
  const start = Date.now();
  for (;;) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // still starting
    }
    if (Date.now() - start > timeoutMs) throw new Error(`Server at ${url} did not start in time`);
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function waitForCdp(url, timeoutMs = 30_000) {
  const start = Date.now();
  for (;;) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // still starting
    }
    if (Date.now() - start > timeoutMs) throw new Error('Chrome remote debugging did not come up');
    await new Promise((r) => setTimeout(r, 250));
  }
}

async function main() {
  const server = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], {
    cwd: new URL('..', import.meta.url).pathname,
    stdio: 'pipe',
    env: { ...process.env },
  });
  let serverOutput = '';
  server.stdout?.on('data', (d) => { serverOutput += String(d); });
  server.stderr?.on('data', (d) => { serverOutput += String(d); });

  const profileDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'lh-profile-'));
  const chrome = spawn(
    '/usr/bin/google-chrome',
    [
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${profileDir}`,
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  const fail = (message, extra) => {
    console.error('lighthouse-dashboard failed:', message);
    if (extra) console.error(String(extra).slice(-3000));
    process.exitCode = 1;
  };

  try {
    await waitForServer(`${BASE}/`);
    console.log('preview server up');
    await waitForCdp(`http://127.0.0.1:${CDP_PORT}/json/version`);

    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP_PORT}`);
    try {
      const context = browser.contexts()[0] ?? (await browser.newContext());
      const page = await context.newPage();
      await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
      await page.getByLabel('Email', { exact: true }).fill('demo@swiftpay.ng');
      await page.getByLabel('Password', { exact: true }).fill('Demo1234');
      await page.getByRole('button', { name: /^log in$/i }).click();
      await page.waitForURL('**/dashboard', { timeout: 30_000 });
      await page.getByText('₦245,750.00').first().waitFor({ timeout: 15_000 });
      // Let charts + polling settle so the audited snapshot is representative.
      await page.waitForTimeout(4000);
      await page.close();
    } finally {
      await browser.close();
    }

    const { default: lighthouse } = await import('lighthouse');
    const dashboardUrl = `${BASE}/dashboard`;
    const result = await lighthouse(dashboardUrl, {
      port: CDP_PORT,
      formFactor: 'mobile',
      screenEmulation: { mobile: true, width: 360, height: 740, deviceScaleFactor: 2, disabled: false },
      throttlingMethod: 'simulate',
      onlyCategories: ['accessibility', 'best-practices', 'performance'],
      disableStorageReset: true,
    });
    const categories = result?.lhr?.categories ?? {};
    const scores = Object.fromEntries(
      Object.entries(categories).map(([key, value]) => [key, Math.round((value?.score ?? 0) * 100)]),
    );
    console.log(`Lighthouse scores (mobile, authenticated dashboard): ${JSON.stringify(scores)}`);
  } catch (error) {
    fail(error?.message ?? error, serverOutput);
  } finally {
    try { chrome.kill('SIGTERM'); } catch { /* already exited */ }
    server.kill('SIGTERM');
    // Best-effort temp profile cleanup (Chrome may still hold lock files).
    setTimeout(() => {
      fs.promises.rm(profileDir, { recursive: true, force: true, maxRetries: 3, retryDelay: 500 }).catch(() => {});
    }, 2000).unref?.();
  }
}

await main();
