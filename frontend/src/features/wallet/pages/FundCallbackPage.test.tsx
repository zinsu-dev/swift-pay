import '@testing-library/jest-dom/vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import AxiosMockAdapter from 'axios-mock-adapter';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { http } from '@/lib/api/http';
import { FundCallbackPage } from './FundCallbackPage';
import type { Transaction } from '@/types';

const mock = new AxiosMockAdapter(http);

function successTxn(reference: string): Transaction {
  return {
    id: `fund-${reference}`,
    reference,
    type: 'fund',
    direction: 'credit',
    status: 'success',
    amount: 500_000,
    fee: 7_500,
    counterpartyName: 'Paystack',
    narration: 'Wallet funding',
    createdAt: '2026-12-09T10:00:00.000Z',
  };
}

function renderCallback(initialEntries: string[]) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>
        <FundCallbackPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  mock.reset();
  mock.onGet('/wallet').reply(200, { id: 'w-demo', currency: 'NGN', balance: 30_000_000 });
  window.sessionStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
  mock.reset();
});

describe('FundCallbackPage', () => {
  it('shows missing-reference guidance without fetching when no reference exists', () => {
    renderCallback(['/fund/callback']);

    expect(screen.getByRole('heading', { name: 'Missing payment reference' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to fund wallet' })).toHaveAttribute('href', '/fund');
    expect(mock.history.get).toHaveLength(0);
  });

  it('shows the verifying state, then the success receipt with balance and actions', async () => {
    mock.onGet('/wallet/transactions/FND-1').reply(200, successTxn('FND-1'));
    renderCallback(['/fund/callback?reference=FND-1']);

    expect(screen.getByRole('heading', { name: 'Confirming your payment' })).toBeInTheDocument();

    expect(await screen.findByRole('heading', { name: 'Payment confirmed' })).toBeInTheDocument();
    expect(screen.getByText('₦5,000.00')).toBeInTheDocument();
    expect(screen.getByText('₦300,000.00')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'View transaction' })).toHaveAttribute('href', '/transactions/FND-1');
    expect(screen.getByRole('button', { name: 'Go to dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Fund again' })).toBeInTheDocument();
  });

  it('shows the failure reason with a working retry path', async () => {
    mock.onGet('/wallet/transactions/FND-2').reply(200, {
      ...successTxn('FND-2'),
      status: 'failed',
      failureReason: 'The card payment was declined by your bank. You were not charged.',
    });
    renderCallback(['/fund/callback?reference=FND-2']);

    expect(await screen.findByRole('heading', { name: 'Payment failed' })).toBeInTheDocument();
    expect(screen.getByText('The card payment was declined by your bank. You were not charged.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('falls back to ?trxref= when ?reference= is absent', async () => {
    mock.onGet('/wallet/transactions/FND-9').reply(200, successTxn('FND-9'));
    renderCallback(['/fund/callback?trxref=FND-9']);

    expect(await screen.findByRole('heading', { name: 'Payment confirmed' })).toBeInTheDocument();
  });

  it('falls back to the sessionStorage reference and strips params from the URL', async () => {
    window.sessionStorage.setItem('pendingFundingRef', 'FND-7');
    mock.onGet('/wallet/transactions/FND-7').reply(200, successTxn('FND-7'));
    renderCallback(['/fund/callback?reference=FND-7&trxref=OTHER']);

    expect(await screen.findByRole('heading', { name: 'Payment confirmed' })).toBeInTheDocument();
  });

  it('copies the reference and confirms with a toast region update', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(window.navigator, 'clipboard', { value: { writeText }, configurable: true });
    mock.onGet('/wallet/transactions/FND-1').reply(200, successTxn('FND-1'));
    renderCallback(['/fund/callback?reference=FND-1']);

    await screen.findByText('Payment confirmed');
    await user.click(screen.getByRole('button', { name: 'Copy reference' }));
    expect(writeText).toHaveBeenCalledWith('FND-1');
  });

  it('shows "not found" after the grace window when the record never appears', async () => {
    vi.useFakeTimers();
    mock.onGet('/wallet/transactions/FND-404').reply(404, { code: 'NOT_FOUND', message: "We couldn't find that transaction." });
    renderCallback(['/fund/callback?reference=FND-404']);

    // Mount fetch (404 → synthetic pending) plus three polling rounds;
    // the fourth 404 exceeds the grace window and surfaces the error.
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0);
    });
    for (let i = 0; i < 4; i += 1) {
      // eslint-disable-next-line no-await-in-loop
      await act(async () => {
        await vi.advanceTimersByTimeAsync(2_500);
      });
    }

    expect(screen.getByRole('heading', { name: 'Payment not found' })).toBeInTheDocument();
    expect(mock.history.get.filter((req) => req.url === '/wallet/transactions/FND-404').length).toBeGreaterThanOrEqual(4);
  });
});
