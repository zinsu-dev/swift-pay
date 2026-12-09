import { type InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from './Input';

export interface SearchFieldProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange' | 'label'> {
  label?: string;
  value: string;
  onChange: (value: string) => void;
}

/**
 * SearchField — controlled search with a clear button when text is present.
 * @example <SearchField label="Search" value={q} onChange={setQ} placeholder="Search transactions…" />
 */
export function SearchField({
  label = 'Search',
  value,
  onChange,
  ...rest
}: SearchFieldProps): React.JSX.Element {
  return (
    <Input
      label={label}
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      leftAddon={<Search aria-hidden size={16} />}
      rightAddon={
        value ? (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded text-text-muted hover:text-text"
          >
            <X aria-hidden size={16} />
          </button>
        ) : undefined
      }
      {...rest}
    />
  );
}
