import '@testing-library/jest-dom/vitest';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PinInput } from './PinInput';

function Harness({ onComplete }: { onComplete?: (value: string) => void }) {
  const [value, setValue] = useState('');
  return <PinInput label="Transaction PIN" value={value} onChange={setValue} onComplete={onComplete} />;
}

describe('PinInput', () => {
  it('auto-advances through boxes and calls onComplete when full', async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();
    render(<Harness onComplete={onComplete} />);

    await user.type(screen.getByLabelText('Digit 1 of 4'), '1');
    expect(screen.getByLabelText('Digit 2 of 4')).toHaveFocus();

    await user.type(screen.getByLabelText('Digit 2 of 4'), '2');
    await user.type(screen.getByLabelText('Digit 3 of 4'), '3');
    await user.type(screen.getByLabelText('Digit 4 of 4'), '4');

    expect(onComplete).toHaveBeenCalledWith('1234');
  });

  it('supports pasting the full code', () => {
    const onChange = vi.fn();
    render(<PinInput label="PIN" value="" onChange={onChange} />);

    fireEvent.paste(screen.getByLabelText('Digit 1 of 4'), {
      clipboardData: { getData: () => '5678' },
    });

    expect(onChange).toHaveBeenCalledWith('5678');
  });

  it('backspace on an empty box clears the previous digit', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    await user.type(screen.getByLabelText('Digit 1 of 4'), '1');
    await user.type(screen.getByLabelText('Digit 2 of 4'), '2');
    // Focus is now on box 3 (empty) — backspace should clear box 2.
    await user.keyboard('{Backspace}');

    expect(screen.getByLabelText('Digit 1 of 4')).toHaveValue('1');
    expect(screen.getByLabelText('Digit 2 of 4')).toHaveValue('');
  });
});
