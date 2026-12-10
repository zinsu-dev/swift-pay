import { describe, expect, it, vi, afterEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { ErrorBoundary } from './ErrorBoundary';

function Bomb({ explode }: { explode: boolean }): React.JSX.Element {
  if (explode) throw new Error('Test crash');
  return <p>All good</p>;
}

function renderWithBoundary(explode: boolean) {
  return render(
    <MemoryRouter>
      <ErrorBoundary context="the test page">
        <Bomb explode={explode} />
      </ErrorBoundary>
    </MemoryRouter>,
  );
}

describe('ErrorBoundary', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders children when nothing throws', () => {
    renderWithBoundary(false);
    expect(screen.getByText('All good')).toBeInTheDocument();
  });

  it('shows the fallback (not a blank screen) when a child throws, without leaking the error', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    renderWithBoundary(true);
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong')).toBeInTheDocument();
    expect(screen.queryByText('Test crash')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /go to dashboard/i })).toBeInTheDocument();
  });

  it('re-renders after Try again is clicked (reset path)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    let shouldThrow = true;
    const Flaky = (): React.JSX.Element => {
      if (shouldThrow) throw new Error('boom');
      return <p>Recovered</p>;
    };
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ErrorBoundary context="the test page">
          <Flaky />
        </ErrorBoundary>
      </MemoryRouter>,
    );
    shouldThrow = false;
    await act(async () => {
      await user.click(screen.getByRole('button', { name: 'Try again' }));
    });
    expect(await screen.findByText('Recovered')).toBeInTheDocument();
  });
});
