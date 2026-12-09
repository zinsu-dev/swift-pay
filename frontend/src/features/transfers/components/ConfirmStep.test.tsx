import '@testing-library/jest-dom/vitest';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConfirmStep } from './ConfirmStep';
import type { Recipient } from '@/types';

const RECIPIENT: Recipient = { id: 'r-ada', name: 'Adaeze Okafor', maskedEmail: 'a***@example.com' };

function Harness({ onConfirm }: { onConfirm: () => void }) {
  const [confirming, setConfirming] = useState(false);
  return (
    <ConfirmStep
      open
      recipient={RECIPIENT}
      amountKobo={2_500_000}
      feeKobo={2_500}
      totalKobo={2_502_500}
      narration="Lunch"
      confirming={confirming}
      onEdit={() => {}}
      onConfirm={() => {
        setConfirming(true);
        onConfirm();
      }}
      onClose={() => {}}
    />
  );
}

describe('ConfirmStep double-submit prevention', () => {
  it('double-clicking Confirm fires onConfirm exactly once', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    render(<Harness onConfirm={onConfirm} />);

    await user.dblClick(screen.getByRole('button', { name: 'Confirm and send' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('disables the confirm button and announces busy while confirming', () => {
    render(
      <ConfirmStep
        open
        recipient={RECIPIENT}
        amountKobo={2_500_000}
        feeKobo={2_500}
        totalKobo={2_502_500}
        narration=""
        confirming
        onEdit={() => {}}
        onConfirm={() => {}}
        onClose={() => {}}
      />,
    );

    const button = screen.getByRole('button', { name: 'Confirm and send' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
    fireEvent.click(button);
  });
});
