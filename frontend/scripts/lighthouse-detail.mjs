/**
 * One-off diagnostic: authenticated mobile audit with failing-audit detail.
 * Shares the login + RDP approach of lighthouse-dashboard.mjs.
 * Usage: node scripts/lighthouse-detail.mjs (deleted after use).
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';

const PORT = 4179;
const BASE = `http://localhost:${PORT}`;
const CDP_PORT = 9334;

async function waitFor(url, timeoutMs = 60000) {
  const start = Date.now();
  for (;;) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* starting */
    }
    if (Date.now() - start > timeoutMs) throw new Error(`timeout waiting for ${url}`);
    await new Promise((r) => setTimeout(r, 500));
  }
}

async function main() {
  const server = spawn('npm', ['run', 'preview', '--', '--port', String(PORT), '--strictPort'], {
    cwd: new URL('..', import.meta.url).pathname,
    stdio: 'pipe',
  });
  let serverOutput = '';
  server.stdout?.on('data', (d) => { serverOutput += String(d); });
  server.stderr?.on('data', (d) => { serverOutput += String(d); });

  const profileDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'lh-detail-'));
  const chrome = spawn(
    '/usr/bin/google-chrome',
    [`--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${profileDir}`, '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', 'about:blank'],
    { stdio: 'ignore' },
  );

  try {
    await waitFor(`${BASE}/`);
    await waitFor(`http://127.0.0.1:${CDP_PORT}/json/version`, 30000);
    console.log('browser up');

    const browser = await chromium.connectOverCDP(`http://127.0.0.1:${CDP_PORT}`);
    try {
      const context = browser.contexts()[0] ?? (await browser.newContext());
      const page = await context.newPage();
      await page.goto(`${BASE}/login`, { waitUntil: 'networkidle' });
      await page.getByLabel('Email', { exact: true }).fill('demo@swiftpay.ng');
      await page.getByLabel('Password', { exact: true }).fill('Demo1234');
      await page.getByRole('button', { name: /^log in$/i }).click();
      await page.waitForURL('**/dashboard', { timeout: 30000 });
      await page.getByText('₦245,750.00').first().waitFor({ timeout: 15000 });
      await page.waitForTimeout(4000);
      await page.close();
    } finally {
      await browser.close();
    }

    const { default: lighthouse } = await import('lighthouse');
    const result = await lighthouse(`${BASE}/dashboard`, {
      port: CDP_PORT,
      formFactor: 'mobile',
      screenEmulation: { mobile: true, width: 360, height: 740, deviceScaleFactor: 2, disabled: false },
      throttlingMethod: 'simulate',
      onlyCategories: ['accessibility', 'best-practices', 'performance'],
      disableStorageReset: true,
    });
    const cats = result.lhr.categories;
    for (const [name, cat] of Object.entries(cats)) {
      console.log(`=== ${name}: ${Math.round(cat.score * 100)}`);
    }
    console.log('--- failing audits (score < 0.9) ---');
    for (const [id, audit] of Object.entries(result.lhr.audits)) {
      if (typeof audit.score === 'number' && audit.score < 0.9) {
        console.log(`${id}: score=${audit.score} | ${audit.title} | ${audit.displayValue ?? ''}`.slice(0, 300));
      }
    }
    console.log('--- done ---');
  } catch (error) {
    console.log('FAILED:', error?.message ?? error);
    console.log(serverOutput.slice(-2000));
  } finally {
    try { chrome.kill('SIGTERM'); } catch { /* already exited */ }
    server.kill('SIGTERM');
    setTimeout(() => {
      fs.promises.rm(profileDir, { recursive: true, force: true }).catch(() => {});
    }, 2000).unref?.();
  }
}

await main();
