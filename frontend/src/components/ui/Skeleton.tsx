import { type HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export type SkeletonVariant = 'line' | 'circle' | 'card';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant;
}

/**
 * Skeleton — loading placeholders. Wraps with role="status" at the call site.
 * @example
 * <div role="status" aria-label="Loading transactions"><Skeleton variant="card" /></div>
 */
export function Skeleton({ variant = 'line', className, ...rest }: SkeletonProps): React.JSX.Element {
  if (variant === 'circle') {
    return <div aria-hidden className={cn('size-11 animate-pulse rounded-full bg-border', className)} {...rest} />;
  }
  if (variant === 'card') {
    return (
      <div aria-hidden className={cn('space-y-2 rounded-xl border border-border bg-surface p-4', className)} {...rest}>
        <div className="h-4 w-2/3 animate-pulse rounded bg-border" />
        <div className="h-4 w-1/3 animate-pulse rounded bg-border" />
        <div className="h-8 w-full animate-pulse rounded-md bg-border" />
      </div>
    );
  }
  return <div aria-hidden className={cn('h-4 w-full animate-pulse rounded bg-border', className)} {...rest} />;
}
