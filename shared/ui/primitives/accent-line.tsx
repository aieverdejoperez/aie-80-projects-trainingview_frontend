// AccentLine v2 — decorative line in primary lime, used as a strong visual divider in hero sections.
// Default spec (LoginHeroLeft): 96x4 horizontal, bg var(--brand-v2-color-primary).
// Sistema plano v2: cero shadow, color via token v2.

import { type VariantProps, cva } from 'class-variance-authority';

import { cn } from '@/shared/utils/cn';

const accentLineVariants = cva('block', {
  variants: {
    orientation: {
      horizontal: '',
      vertical: '',
    },
    size: {
      sm: '',
      md: '',
      lg: '',
    },
  },
  compoundVariants: [
    { orientation: 'horizontal', size: 'sm', class: 'h-1 w-16' },
    { orientation: 'horizontal', size: 'md', class: 'h-1 w-24' },
    { orientation: 'horizontal', size: 'lg', class: 'h-1.5 w-32' },
    { orientation: 'vertical', size: 'sm', class: 'h-16 w-1' },
    { orientation: 'vertical', size: 'md', class: 'h-24 w-1' },
    { orientation: 'vertical', size: 'lg', class: 'h-32 w-1.5' },
  ],
  defaultVariants: {
    orientation: 'horizontal',
    size: 'md',
  },
});

export interface AccentLineProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'role' | 'aria-orientation'>,
    VariantProps<typeof accentLineVariants> {
  /** Override del color (token v2). Default = var(--brand-v2-color-primary). */
  color?: string;
}

export function AccentLine({
  orientation = 'horizontal',
  size = 'md',
  color,
  className,
  style,
  ...rest
}: AccentLineProps) {
  return (
    <span
      role="separator"
      tabIndex={-1}
      aria-orientation={orientation ?? 'horizontal'}
      aria-hidden="true"
      className={cn(accentLineVariants({ orientation, size }), className)}
      style={{
        backgroundColor: color ?? 'var(--brand-v2-color-primary)',
        ...style,
      }}
      {...rest}
    />
  );
}
