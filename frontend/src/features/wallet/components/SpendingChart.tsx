import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ErrorState, Skeleton, Tabs } from '@/components/ui';
import { useSpendingSummary } from '@/features/wallet/hooks';
import { formatNaira } from '@/lib/money';
import type { SpendingRange } from '@/types';

interface TooltipEntry {
  name?: string;
  value?: number | string;
}

function SpendingTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipEntry[]; label?: string }): React.JSX.Element | null {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-md border border-border bg-surface px-3 py-2 text-sm">
      <p className="font-bold text-text">{label}</p>
      {payload.map((entry) => {
        const kobo = typeof entry.value === 'number' ? Math.round(entry.value) : 0;
        return (
          <p key={entry.name} className="money text-text-secondary">
            {entry.name === 'credit' ? 'In' : 'Out'}: <span className="font-bold text-text">{formatNaira(kobo)}</span>
          </p>
        );
      })}
    </div>
  );
}

function shortLabel(isoDate: string, range: SpendingRange): string {
  const date = new Date(`${isoDate}T00:00:00`);
  if (range === '7d') return date.toLocaleDateString('en-NG', { weekday: 'short' });
  return date.toLocaleDateString('en-NG', { day: 'numeric', month: 'short' });
}

/**
 * Spending chart block: 7d/30d toggle, exact Naira tooltips via formatNaira,
 * and a screen-reader text summary of the totals (integer kobo throughout).
 */
export function SpendingChart(): React.JSX.Element {
  const [range, setRange] = useState<SpendingRange>('7d');
  const summary = useSpendingSummary(range);

  const rows = (summary.data ?? []).map((point) => ({
    ...point,
    label: shortLabel(point.date, range),
  }));
  const totalCredit = rows.reduce((sum, row) => sum + row.credit, 0);
  const totalDebit = rows.reduce((sum, row) => sum + row.debit, 0);
  const rangeLabel = range === '7d' ? 'last 7 days' : 'last 30 days';

  return (
    <section aria-label="Spending chart" className="rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-bold text-text">Spending</h2>
        <Tabs
          tabs={[
            { id: '7d', label: '7 days' },
            { id: '30d', label: '30 days' },
          ]}
          value={range}
          onChange={(id) => setRange(id as SpendingRange)}
          ariaLabel="Chart range"
        />
      </div>

      {summary.isPending && <Skeleton variant="line" className="h-44" aria-label="Loading spending chart" />}

      {summary.isError && !summary.isPending && (
        <ErrorState title="Couldn't load spending" hint="Balance and transactions above are unaffected." onRetry={() => summary.refetch()} />
      )}

      {summary.data && (
        <>
          {rows.length === 0 ? (
            <p className="py-8 text-center text-sm text-text-secondary">No activity in this range yet.</p>
          ) : (
            <div className="h-52" role="img" aria-label={`Bar chart of money in versus money out for the ${rangeLabel}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows} margin={{ top: 8, right: 4, bottom: 0, left: 0 }} barGap={2}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    minTickGap={24}
                    tick={{ fill: 'var(--text-muted)', fontSize: 11 }}
                  />
                  <YAxis
                    width={86}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--text-muted)', fontSize: 10 }}
                    tickFormatter={(value: number) => formatNaira(Math.round(value))}
                  />
                  <Tooltip content={<SpendingTooltip />} cursor={{ fill: 'var(--brand-soft)' }} />
                  <Bar dataKey="credit" name="credit" fill="var(--success)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="debit" name="debit" fill="var(--danger)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="sr-only" aria-live="polite">
            In the {rangeLabel} you received {formatNaira(totalCredit)} and spent {formatNaira(totalDebit)}.
          </p>
          <div aria-hidden className="mt-3 flex flex-wrap gap-4 text-xs text-text-secondary">
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-success" /> In <span className="money font-bold text-text">{formatNaira(totalCredit)}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-danger" /> Out <span className="money font-bold text-text">{formatNaira(totalDebit)}</span>
            </span>
          </div>
        </>
      )}
    </section>
  );
}
