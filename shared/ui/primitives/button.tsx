// Button — canonical interactive primitive.
//
// Spec: shared/design/DESIGN.md §2.1.
// Every visible button in the app is this component. Raw <button> HTML
// elsewhere is blocked by ESLint (PR #6) so every click flows through here.
//
// Three contracts at once:
//   1. Design — variant + size + state map to design tokens (no literals).
//   2. Accessibility — focus-visible ring, aria-busy/disabled, min hit target.
//   3. Analytics — `eventId` is required; click emits a typed event with the
//      Button's variant + size as default props, merged with caller-provided
//      `eventProps`.

'use client'

import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'

import { useTrack, type EventId } from '@/shared/analytics'
import { cn } from '@/shared/utils/cn'

import { Spinner } from './spinner'

const buttonStyles = cva(
  // Base — applies to every variant. Token references only.
  [
    'relative inline-flex select-none items-center justify-center gap-2',
    'whitespace-nowrap font-medium',
    'rounded-md',
    'transition-[background-color,border-color,color,box-shadow,transform]',
    'duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]',
    'focus-visible:outline-2 focus-visible:outline-offset-2',
    'focus-visible:outline-[var(--color-primary)]',
    'disabled:cursor-not-allowed disabled:opacity-60',
    'active:scale-[0.98] motion-reduce:active:scale-100',
  ],
  {
    variants: {
      variant: {
        primary: [
          'bg-[var(--color-primary)] text-white',
          'shadow-[var(--shadow-cta)]',
          'hover:bg-[var(--color-primary-deep)]',
          'active:shadow-none',
        ],
        secondary: [
          'bg-[var(--color-surface)] text-[var(--color-text)]',
          'border border-[var(--color-border)]',
          'hover:bg-[var(--color-surface-muted)]',
        ],
        ghost: [
          'bg-transparent text-[var(--color-text)]',
          'hover:bg-[var(--color-surface-muted)]',
        ],
        danger: [
          'bg-[var(--color-danger)] text-white',
          'hover:opacity-90',
        ],
        link: [
          'bg-transparent text-[var(--color-primary)] underline-offset-4',
          'hover:underline',
          'active:scale-100', // links do not press
        ],
      },
      size: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-base',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
    },
    compoundVariants: [
      {
        variant: 'link',
        className: 'h-auto px-0 shadow-none',
      },
    ],
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  },
)

export type ButtonVariant = NonNullable<VariantProps<typeof buttonStyles>['variant']>
export type ButtonSize = NonNullable<VariantProps<typeof buttonStyles>['size']>

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    VariantProps<typeof buttonStyles> {
  /** Required typed analytics id. See `shared/analytics/events.ts`. */
  eventId: EventId
  /** Extra payload merged into the emitted event. */
  eventProps?: Record<string, unknown>
  /** Show spinner and block interaction. */
  loading?: boolean
  /** Icon rendered before the label. Hidden while loading. */
  iconLeft?: React.ReactNode
  /** Icon rendered after the label. Hidden while loading. */
  iconRight?: React.ReactNode
  /** Render the child element via Radix Slot — used for polymorphism, e.g. <Button asChild><Link/></Button>. */
  asChild?: boolean
  children?: React.ReactNode
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    className,
    variant,
    size,
    fullWidth,
    eventId,
    eventProps,
    loading = false,
    disabled,
    iconLeft,
    iconRight,
    asChild = false,
    onClick,
    children,
    type,
    ...rest
  },
  ref,
) {
  const track = useTrack()
  const Comp = asChild ? Slot : 'button'
  const isLocked = loading || disabled
  const spinnerSize = size ?? 'md'

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (isLocked) {
        event.preventDefault()
        return
      }
      track(eventId, { variant: variant ?? 'primary', size: size ?? 'md', ...eventProps })
      onClick?.(event)
    },
    [isLocked, track, eventId, variant, size, eventProps, onClick],
  )

  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type ?? 'button'}
      data-event-id={eventId}
      data-variant={variant ?? 'primary'}
      data-size={size ?? 'md'}
      data-loading={loading || undefined}
      aria-busy={loading || undefined}
      aria-disabled={disabled || undefined}
      disabled={isLocked}
      className={cn(buttonStyles({ variant, size, fullWidth }), className)}
      onClick={handleClick}
      {...rest}
    >
      {loading ? (
        <Spinner size={spinnerSize} aria-label="Cargando" />
      ) : (
        iconLeft && <span className="inline-flex shrink-0">{iconLeft}</span>
      )}
      {children}
      {!loading && iconRight && <span className="inline-flex shrink-0">{iconRight}</span>}
    </Comp>
  )
})
