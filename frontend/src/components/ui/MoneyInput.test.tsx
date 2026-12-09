import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MoneyInput } from './MoneyInput';

describe('MoneyInput', () => {
  it('typing "1500" shows "1,500" and reports 150000 kobo', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<MoneyInput label="Amount" onValueChange={onValueChange} />);

    const input = screen.getByLabelText(/amount in naira/i);
    await user.type(input, '1500');

    expect(input).toHaveValue('1,500');
    expect(onValueChange).toHaveBeenLastCalledWith(150000);
  });

  it('ignores letters and reports null when cleared', async () => {
    const user = userEvent.setup();
    const onValueChange = vi.fn();
    render(<MoneyInput label="Amount" onValueChange={onValueChange} />);

    const input = screen.getByLabelText(/amount in naira/i);
    await user.type(input, 'abc');
    expect(input).toHaveValue('');
    expect(onValueChange).not.toHaveBeenCalled();

    await user.type(input, '25');
    expect(input).toHaveValue('25');
    expect(onValueChange).toHaveBeenLastCalledWith(2500);

    await user.clear(input);
    expect(input).toHaveValue('');
    expect(onValueChange).toHaveBeenLastCalledWith(null);
  });
});
