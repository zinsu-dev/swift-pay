import '@testing-library/jest-dom/vitest';
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './Button';

describe('Button', () => {
  it('fires onClick when enabled', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Pay now</Button>);

    await user.click(screen.getByRole('button', { name: 'Pay now' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('loading disables the button, sets aria-busy, and blocks clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button loading onClick={onClick}>
        Pay now
      </Button>,
    );

    const button = screen.getByRole('button', { name: /pay now/i });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');

    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('disabled blocks clicks', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Pay now
      </Button>,
    );

    await user.click(screen.getByRole('button', { name: 'Pay now' }));
    expect(onClick).not.toHaveBeenCalled();
  });
});
