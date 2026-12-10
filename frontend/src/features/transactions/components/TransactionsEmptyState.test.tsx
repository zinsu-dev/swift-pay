import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { TransactionsEmptyState } from './TransactionsEmptyState';

describe('TransactionsEmptyState', () => {
  it('shows the new-wallet message with a working Fund wallet action', () => {
    const onFundWallet = vi.fn();
    render(<TransactionsEmptyState filtered={false} onFundWallet={onFundWallet} />);
    expect(screen.getByText('No transactions yet')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /clear filters/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /fund wallet/i }));
    expect(onFundWallet).toHaveBeenCalledTimes(1);
  });

  it('shows the no-matches message with a working Clear filters button', () => {
    const onClearFilters = vi.fn();
    render(<TransactionsEmptyState filtered onClearFilters={onClearFilters} />);

    expect(screen.getByText('No results match your filters')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /clear filters/i }));
    expect(onClearFilters).toHaveBeenCalledTimes(1);
  });
});
