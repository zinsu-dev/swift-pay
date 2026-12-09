import * as TabsPrimitive from '@radix-ui/react-tabs';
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
 * Tabs — Radix-powered: arrow-key navigation, aria-selected, roving tabindex.
 * @example <Tabs tabs={[{id:'all',label:'All'}]} value={tab} onChange={setTab} ariaLabel="Filter" />
 */
export function Tabs({ tabs, value, onChange, ariaLabel = 'Sections' }: TabsProps): React.JSX.Element {
  return (
    <TabsPrimitive.Root value={value} onValueChange={onChange}>
      <TabsPrimitive.List
        aria-label={ariaLabel}
        className="flex gap-1 overflow-x-auto rounded-md border border-border bg-surface p-1"
      >
        {tabs.map((tab) => (
          <TabsPrimitive.Trigger
            key={tab.id}
            value={tab.id}
            className={cn(
              'min-h-[44px] flex-1 whitespace-nowrap rounded px-4 text-sm font-semibold text-text-secondary transition-colors',
              'hover:text-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
              'data-[state=active]:bg-brand data-[state=active]:text-brand-foreground',
            )}
          >
            {tab.label}
          </TabsPrimitive.Trigger>
        ))}
      </TabsPrimitive.List>
    </TabsPrimitive.Root>
  );
}
