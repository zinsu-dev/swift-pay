import { Input, SearchField, Select, Tabs } from '@/components/ui';
import type { FilterDraft, TypeFilter } from '../useTransactionFilters';

export interface TransactionFilterFieldsProps {
  values: FilterDraft;
  onChange: (patch: Partial<FilterDraft>) => void;
  searchInput: string;
  onSearchInputChange: (value: string) => void;
}

const TYPE_TABS = [
  { id: 'all', label: 'All' },
  { id: 'fund', label: 'Fund' },
  { id: 'transfer', label: 'Transfer' },
  { id: 'withdrawal', label: 'Withdrawal' },
];

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'success', label: 'Success' },
  { value: 'failed', label: 'Failed' },
];

/** Presentational filter fields — reused by the desktop bar and the mobile drawer. */
export function TransactionFilterFields({
  values,
  onChange,
  searchInput,
  onSearchInputChange,
}: TransactionFilterFieldsProps): React.JSX.Element {
  return (
    <div className="space-y-3">
      <div>
        <p className="mb-1.5 text-sm font-semibold text-text">Type</p>
        <Tabs
          tabs={TYPE_TABS}
          value={values.type}
          onChange={(id) => onChange({ type: id as TypeFilter })}
          ariaLabel="Filter by type"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="Status"
          value={values.status}
          onValueChange={(value) => onChange({ status: value as FilterDraft['status'] })}
          options={STATUS_OPTIONS}
          placeholder="All statuses"
        />
        <SearchField
          label="Search"
          value={searchInput}
          onChange={onSearchInputChange}
          placeholder="Reference or name…"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="From"
          type="date"
          value={values.from}
          max={values.to || undefined}
          onChange={(event) => onChange({ from: event.target.value })}
        />
        <Input
          label="To"
          type="date"
          value={values.to}
          min={values.from || undefined}
          onChange={(event) => onChange({ to: event.target.value })}
        />
      </div>
    </div>
  );
}
