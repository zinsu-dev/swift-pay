import { cn } from '@/lib/cn';

export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps {
  name: string;
  src?: string;
  size?: AvatarSize;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  sm: 'size-9 text-xs',
  md: 'size-11 text-sm',
  lg: 'size-14 text-base',
};

/** Intrinsic pixel dimensions per size so images never shift layout. */
const SIZE_PX: Record<AvatarSize, number> = {
  sm: 36,
  md: 44,
  lg: 56,
};

/**
 * Avatar — photo with initials fallback. Always named for screen readers.
 * @example <Avatar name="Adaeze Okafor" /> <Avatar name="Tunde Bakare" src="/tunde.jpg" />
 */
export function Avatar({ name, src, size = 'md', className }: AvatarProps): React.JSX.Element {
  const initials = name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

  if (src) {
    const px = SIZE_PX[size];
    return <img src={src} alt={name} width={px} height={px} loading="lazy" className={cn('aspect-square rounded-full object-cover', SIZE_CLASSES[size], className)} />;
  }
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full bg-brand-soft font-bold text-brand',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {initials}
    </span>
  );
}
