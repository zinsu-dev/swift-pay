import { useId, useRef } from 'react';
import { cn } from '@/lib/cn';

export interface TabItem {
  id: string;
  label: string;
}

export interface TabsProps {
  tabs: TabItem[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}

/**
 * Tabs — single-select segmented control (spending range, filters).
 *
 * These controls pick one option from a set and render their content
 * elsewhere, so they use radiogroup semantics (role=radio +
 * aria-checked) rather than tab/tabpanel semantics. This keeps the
 * accessible tree honest: no aria-controls dangling at panels that
 * don't exist, full keyboard support (arrows/Home/End), roving tabindex.
 *
 * @example <Tabs tabs={[{id:'7d',label:'7 days'}]} value={range} onChange={setRange} ariaLabel="Chart range" />
 */
export function Tabs({ tabs, value, onChange, ariaLabel = 'Sections' }: TabsProps): React.JSX.Element {
  const groupId = useId();
  const refs = useRef<Array<HTMLButtonElement | null>>([]);

  const focusTab = (index: number): void => {
    const next = refs.current[(index + tabs.length) % tabs.length];
    next?.focus();
  };

  const onKeyDown = (event: React.KeyboardEvent, index: number): void => {
    let next: number | null = null;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = index + 1;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = index - 1;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    event.preventDefault();
    const target = tabs[(next + tabs.length) % tabs.length];
    if (target) {
      onChange(target.id);
      focusTab((next + tabs.length) % tabs.length);
    }
  };

  return (
    <div role="radiogroup" aria-label={ariaLabel} className="flex gap-1 overflow-x-auto rounded-md border border-border bg-surface p-1">
      {tabs.map((tab, index) => {
        const selected = tab.id === value;
        return (
          <button
            key={tab.id}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            id={`${groupId}-${tab.id}`}
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'min-h-[44px] flex-1 whitespace-nowrap rounded px-4 text-sm font-semibold transition-colors',
              'hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              selected ? 'bg-brand text-brand-foreground' : 'text-text-secondary',
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
