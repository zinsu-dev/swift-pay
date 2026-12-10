import { expect, test } from '@playwright/test';
import { loginAs, readMockCounter } from './helpers';

test.describe('send money', () => {
  test('full flow: recipient → amount → confirm → PIN → receipt → transaction appears', async ({ page }) => {
    await loginAs(page);

    // Recipient step: search and pick Adaeze Okafor.
    await page.goto('/send');
    await page.getByLabel('Recipient', { exact: true }).fill('Adaeze');
    await expect(page.getByRole('list', { name: 'Matching recipients' })).toBeVisible();
    await page.getByRole('button', { name: 'Send to Adaeze Okafor' }).click();

    // Amount step.
    await expect(page.getByRole('heading', { name: /how much|amount/i })).toBeVisible();
    await page.getByLabel('Amount in Naira').fill('25,000');
    await page.getByRole('button', { name: /review transfer/i }).click();

    // Confirm modal.
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByRole('button', { name: 'Confirm and send' }).click();

    // PIN step (dev PIN is 1234).
    for (const [i, digit] of ['1', '2', '3', '4'].entries()) {
      await page.getByLabel(`Digit ${i + 1} of 4`).fill(digit);
    }
    await page.getByRole('button', { name: 'Authorize transfer' }).click();

    // Receipt shows the new reference.
    const receiptRef = page.locator('[data-testid="transfer-reference"]');
    await expect(receiptRef).toBeVisible();
    const reference = ((await receiptRef.textContent()) ?? '').trim();
    expect(reference).toMatch(/^SWP-\d+$/);

    // The transfer appears in the transactions list without a reload.
    await page.getByRole('button', { name: 'View transaction' }).click();
    await expect(page).toHaveURL(/\/transactions\/tx-new-1$/);
    await expect(page.getByText(reference, { exact: true }).first()).toBeVisible();

    // Dashboard balance dropped by amount + fee. Close the drawer, then
    // navigate in-app via the sidebar so the mock ledger survives.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
    await page.getByRole('link', { name: 'Home', exact: true }).first().click();
    await expect(page.getByTestId('balance-amount')).toHaveText('₦220,725.00');
  });

  test('double-clicking confirm sends exactly one transfer', async ({ page }) => {
    await loginAs(page);
    await page.evaluate(() => {
      (window as unknown as { __mswTransferPosts?: number }).__mswTransferPosts = 0;
    });

    await page.goto('/send');
    await page.getByLabel('Recipient', { exact: true }).fill('Tunde');
    await expect(page.getByRole('list', { name: 'Matching recipients' })).toBeVisible();
    await page.getByRole('button', { name: 'Send to Tunde Bakare' }).click();
    await page.getByLabel('Amount in Naira').fill('10,000');
    await page.getByRole('button', { name: /review transfer/i }).click();
    const confirm = page.getByRole('button', { name: 'Confirm and send' });
    await confirm.dblclick({ delay: 60 });

    // PIN step appears exactly once and only one POST ever fired.
    await page.getByLabel('Digit 1 of 4').fill('1');
    await page.getByLabel('Digit 2 of 4').fill('2');
    await page.getByLabel('Digit 3 of 4').fill('3');
    await page.getByLabel('Digit 4 of 4').fill('4');
    await page.getByRole('button', { name: 'Authorize transfer' }).click();
    await expect(page.getByTestId('transfer-reference')).toBeVisible();
    expect(await readMockCounter(page, '__mswTransferPosts')).toBe(1);
  });
});
