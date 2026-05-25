// Spinner — used by Button when loading. Pure SVG, no JS animation.
// Sizes map to the Button size scale.

import { cn } from '@/shared/utils/cn';

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  'aria-label'?: string;
}

const sizeMap: Record<NonNullable<SpinnerProps['size']>, string> = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
};

export function Spinner({
  size = 'md',
  className,
  'aria-label': ariaLabel = 'Cargando',
}: SpinnerProps) {
  return (
    <svg
      className={cn('animate-spin', sizeMap[size], className)}
      viewBox="0 0 24 24"
      fill="none"
      // biome-ignore lint/a11y/useSemanticElements: role="status" en SVG inline es idiomático para loading spinner; <output> requeriría wrap extra
      role="status"
      aria-label={ariaLabel}
    >
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" />
      <path
        d="M22 12a10 10 0 0 1-10 10"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}
