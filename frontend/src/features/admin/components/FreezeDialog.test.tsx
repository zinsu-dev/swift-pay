import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FreezeDialog } from './FreezeDialog';
import type { AdminUser } from '@/types';

const USER: AdminUser = {
  id: 'u-101',
  name: 'Test User',
  email: 'test.user1@example.com',
  role: 'user',
  status: 'active',
  walletBalance: 100_000,
  createdAt: '2026-01-01T00:00:00.000Z',
  lastLoginAt: null,
};

function renderDialog(props?: Partial<Parameters<typeof FreezeDialog>[0]>) {
  const onConfirm = vi.fn();
  render(
    <FreezeDialog
      open
      onOpenChange={() => {}}
      user={USER}
      submitting={false}
      serverError={null}
      onConfirm={onConfirm}
      {...props}
    />,
  );
  return onConfirm;
}

describe('FreezeDialog', () => {
  it('keeps confirm disabled until a valid reason is typed, then submits it', async () => {
    const user = userEvent.setup();
    const onConfirm = renderDialog();
    const confirm = screen.getByRole('button', { name: /freeze account/i });
    expect(confirm).toBeDisabled();

    const reason = screen.getByLabelText(/reason for freezing/i);
    await user.type(reason, 'short');
    expect(await screen.findByText(/at least 10 characters/i)).toBeInTheDocument();
    expect(confirm).toBeDisabled();

    await user.clear(reason);
    await user.type(reason, 'Suspected account takeover — BVN mismatch on file.');
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onConfirm).toHaveBeenCalledWith('Suspected account takeover — BVN mismatch on file.');
  });

  it('surfaces server errors in an alert', () => {
    renderDialog({ serverError: 'This user is already frozen.' });
    expect(screen.getByRole('alert')).toHaveTextContent('This user is already frozen.');
  });
});
