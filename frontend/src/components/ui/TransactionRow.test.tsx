import '@testing-library/jest-dom/vitest';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { TransactionRow } from './TransactionRow';

describe('TransactionRow', () => {
  it('renders credits with "+" in the success color', () => {
    render(<TransactionRow title="Salary" date="Today" amountKobo={18000000} type="credit" />);

    const amount = screen.getByTestId('txn-amount');
    expect(amount).toHaveTextContent('+₦180,000.00');
    expect(amount.className).toContain('text-success');
  });

  it('renders debits with "−" in the neutral color', () => {
    render(<TransactionRow title="Transfer to Chiamaka" date="Today" amountKobo={2500000} type="debit" />);

    const amount = screen.getByTestId('txn-amount');
    expect(amount).toHaveTextContent('−₦25,000.00');
    expect(amount.className).not.toContain('text-success');
    expect(amount.className).toContain('text-text');
  });
});
