import { cn } from '@/lib/cn';

export interface PaginationProps {
  /** Zero-based current page. */
  page: number;
  pageCount: number;
  onChange: (page: number) => void;
}

/**
 * Pagination — numbered, 44px targets, aria-current on the active page.
 * @example <Pagination page={page} pageCount={5} onChange={setPage} />
 */
export function Pagination({ page, pageCount, onChange }: PaginationProps): React.JSX.Element | null {
  if (pageCount <= 1) return null;

  // Compact window for large sets: 1 … c-1 c c+1 … N
  const numbers: Array<number | '…'> = [];
  if (pageCount <= 7) {
    for (let i = 0; i < pageCount; i++) numbers.push(i);
  } else {
    numbers.push(0);
    if (page > 2) numbers.push('…');
    for (let i = Math.max(1, page - 1); i <= Math.min(pageCount - 2, page + 1); i++) numbers.push(i);
    if (page < pageCount - 3) numbers.push('…');
    numbers.push(pageCount - 1);
  }

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1">
      <button
        type="button"
        disabled={page === 0}
        onClick={() => onChange(page - 1)}
        aria-label="Go to previous page"
        className="min-h-[44px] rounded-md border border-border px-4 text-sm font-semibold text-text-secondary hover:text-text disabled:opacity-40"
      >
        Prev
      </button>
      {numbers.map((n, i) =>
        n === '…' ? (
          <span key={`gap-${i}`} aria-hidden className="px-1 text-text-muted">
            …
          </span>
        ) : (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            aria-label={`Go to page ${n + 1}`}
            aria-current={n === page ? 'page' : undefined}
            className={cn(
              'min-h-[44px] min-w-[44px] rounded-md px-3 text-sm font-semibold',
              n === page ? 'bg-brand text-brand-foreground' : 'text-text-secondary hover:bg-brand-soft hover:text-text',
            )}
          >
            {n + 1}
          </button>
        ),
      )}
      <button
        type="button"
        disabled={page >= pageCount - 1}
        onClick={() => onChange(page + 1)}
        aria-label="Go to next page"
        className="min-h-[44px] rounded-md border border-border px-4 text-sm font-semibold text-text-secondary hover:text-text disabled:opacity-40"
      >
        Next
      </button>
    </nav>
  );
}
