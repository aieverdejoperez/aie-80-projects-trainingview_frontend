'use client';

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

import { Slot } from '@radix-ui/react-slot';
import { type VariantProps, cva } from 'class-variance-authority';
import * as React from 'react';

import { type EventId, useTrack } from '@/shared/analytics';
import { cn } from '@/shared/utils/cn';

import { Spinner } from './spinner';

const buttonStyles = cva(
  // Base — applies to every variant. Token references only.
  [
    'relative inline-flex select-none items-center justify-center gap-2',
    'whitespace-nowrap',
    // Branding: tipografía Hanken + pill universal + foco neón lima.
    'font-[family-name:var(--font-body)] font-semibold',
    'rounded-[var(--radius-pill)]',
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
        // CTA: fondo lima + texto on-primary oscuro (el lima es acento de fondo, nunca
        // texto), uppercase, plano. Ver app/brand-tokens.css + auth-styles.ts.
        // NOTA DE DISEÑO (raíz): el hover de cada variant va condicionado a que el botón
        // NO esté marcado como seleccionado. Un control ya activo no debe reaccionar al
        // pasar por encima — el hover comunica "puedes pulsar esto para cambiar de estado",
        // y sobre el estado vigente sólo genera ruido (el caso típico: la pastilla activa
        // parpadeando a gris). Se detecta por `aria-selected`, `aria-pressed` o
        // `data-state=active`, que es como marcan la selección los tablists y los toggles.
        // Las clases se escriben literales porque el escáner de Tailwind no ve utilidades
        // construidas por interpolación.
        primary: [
          'bg-[var(--color-primary)] text-[var(--color-on-primary)]',
          'uppercase tracking-wide',
          'shadow-none',
          '[&:not([aria-selected=true]):not([aria-pressed=true]):not([data-state=active])]:hover:opacity-95',
        ],
        secondary: [
          'bg-[var(--color-surface-muted)] text-[var(--color-text-strong)]',
          'uppercase tracking-wide',
          '[&:not([aria-selected=true]):not([aria-pressed=true]):not([data-state=active])]:hover:opacity-90',
        ],
        ghost: [
          'bg-transparent text-[var(--color-text-strong)]',
          '[&:not([aria-selected=true]):not([aria-pressed=true]):not([data-state=active])]:hover:bg-[var(--color-surface-muted)]',
        ],
        danger: [
          'bg-[var(--color-danger)] text-white',
          'uppercase tracking-wide',
          '[&:not([aria-selected=true]):not([aria-pressed=true]):not([data-state=active])]:hover:opacity-90',
        ],
        // Link legible: texto oscuro subrayado (NO lima — sería ilegible).
        link: [
          'bg-transparent text-[var(--color-text-strong)] underline underline-offset-4',
          'hover:opacity-80',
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
);

export type ButtonVariant = NonNullable<VariantProps<typeof buttonStyles>['variant']>;
export type ButtonSize = NonNullable<VariantProps<typeof buttonStyles>['size']>;

export interface ButtonProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children'>,
    VariantProps<typeof buttonStyles> {
  /** Required typed analytics id. See `shared/analytics/events.ts`. */
  eventId: EventId;
  /** Extra payload merged into the emitted event. */
  eventProps?: Record<string, unknown>;
  /** Show spinner and block interaction. */
  loading?: boolean;
  /** Icon rendered before the label. Hidden while loading. */
  iconLeft?: React.ReactNode;
  /** Icon rendered after the label. Hidden while loading. */
  iconRight?: React.ReactNode;
  /** Render the child element via Radix Slot — used for polymorphism, e.g. <Button asChild><Link/></Button>. */
  asChild?: boolean;
  children?: React.ReactNode;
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
  const track = useTrack();
  const Comp = asChild ? Slot : 'button';
  const isLocked = loading || disabled;
  const spinnerSize = size ?? 'md';

  const handleClick = React.useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      if (isLocked) {
        event.preventDefault();
        return;
      }
      track(eventId, {
        variant: variant ?? 'primary',
        size: size ?? 'md',
        ...eventProps,
      });
      onClick?.(event);
    },
    [isLocked, track, eventId, variant, size, eventProps, onClick],
  );

  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : (type ?? 'button')}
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
      {asChild ? (
        // Con `asChild` el contenido lo provee el elemento hijo (p.ej. <Link/>):
        // Radix `Slot` exige UN ÚNICO hijo (React.Children.count === 1), así que NO
        // se pueden emitir los wrappers de icono/spinner aquí — petaría con
        // "React.Children.only". El hijo gestiona su propio icono+label.
        children
      ) : (
        <>
          {loading ? (
            <Spinner size={spinnerSize} aria-label="Cargando" />
          ) : (
            iconLeft && <span className="inline-flex shrink-0">{iconLeft}</span>
          )}
          {children}
          {!loading && iconRight && <span className="inline-flex shrink-0">{iconRight}</span>}
        </>
      )}
    </Comp>
  );
});
