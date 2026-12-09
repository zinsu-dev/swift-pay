import { useId } from 'react';
import * as SelectPrimitive from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  label: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  helper?: string;
  error?: string;
  disabled?: boolean;
  id?: string;
  name?: string;
}

/**
 * Select — Radix-powered listbox: arrow-key navigation, typeahead, Esc.
 * @example <Select label="Bank" options={BANKS} value={bank} onValueChange={setBank} placeholder="Choose bank" />
 */
export function Select({
  label,
  options,
  value,
  defaultValue,
  onValueChange,
  placeholder = 'Select…',
  helper,
  error,
  disabled,
  id,
  name,
}: SelectProps): React.JSX.Element {
  const autoId = useId();
  const triggerId = id ?? `select-${autoId}`;
  const helperId = helper ? `${triggerId}-helper` : undefined;
  const errorId = error ? `${triggerId}-error` : undefined;

  return (
    <div className="w-full">
      <span id={`${triggerId}-label`} className="mb-1.5 block text-sm font-semibold text-text">
        {label}
      </span>
      <SelectPrimitive.Root
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        disabled={disabled}
        name={name}
      >
        <SelectPrimitive.Trigger
          id={triggerId}
          aria-labelledby={`${triggerId}-label`}
          aria-invalid={Boolean(error)}
          aria-describedby={[helperId, errorId].filter(Boolean).join(' ') || undefined}
          className={cn(
            'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-md border bg-surface px-3 text-sm text-text',
            'focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:cursor-not-allowed disabled:opacity-50',
            error ? 'border-danger' : 'border-border',
          )}
        >
          <SelectPrimitive.Value placeholder={<span className="text-text-muted">{placeholder}</span>} />
          <SelectPrimitive.Icon aria-hidden>
            <ChevronDown size={16} className="text-text-muted" />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className="z-50 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-md border border-border bg-surface"
          >
            <SelectPrimitive.Viewport className="max-h-60 overflow-y-auto p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded px-3 text-sm text-text outline-none data-[highlighted]:bg-brand-soft data-[disabled]:opacity-50"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <Check aria-hidden size={16} className="text-brand" />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {helper && !error && (
        <p id={helperId} className="mt-1.5 text-xs text-text-secondary">
          {helper}
        </p>
      )}
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
