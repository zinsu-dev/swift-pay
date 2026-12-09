import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input, type InputProps } from './Input';

export interface PasswordInputProps extends Omit<InputProps, 'type' | 'rightAddon'> {}

/**
 * PasswordInput — show/hide toggle with aria-pressed. RHF-compatible.
 * @example <PasswordInput label="Password" {...register('password')} />
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(props, ref) {
    const [shown, setShown] = useState(false);

    return (
      <Input
        ref={ref}
        type={shown ? 'text' : 'password'}
        autoComplete="current-password"
        rightAddon={
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            aria-pressed={shown}
            aria-label={shown ? 'Hide password' : 'Show password'}
            className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded text-text-muted hover:text-text"
          >
            {shown ? <EyeOff aria-hidden size={18} /> : <Eye aria-hidden size={18} />}
          </button>
        }
        {...props}
      />
    );
  },
);
