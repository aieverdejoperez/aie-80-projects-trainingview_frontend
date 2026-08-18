// Card — surface container. Composes via subcomponents (Header, Title, Body, Footer)
// so feature code never owns layout decisions.
//
// Spec: shared/design/DESIGN.md §2.3.
//
// Branding v2 (2026-06): superficie blanca (surface-page) + borde divider, texto
// onyx, radio suave (la card NO es pill). Sistema PLANO — sin sombras pesadas: la
// variante `elevation` se conserva en la API pero ya no inyecta shadow (v2 es
// plano por diseño). Solo tokens var(--*). Las pantallas NO se tocan.

import { type VariantProps, cva } from 'class-variance-authority';
import * as React from 'react';

import { cn } from '@/shared/utils/cn';

const cardStyles = cva(
  'flex flex-col bg-[var(--color-surface)] border border-[var(--color-border-soft)] text-[var(--color-text-strong)]',
  {
    variants: {
      padding: {
        none: '',
        sm: 'p-3',
        md: 'p-4',
        lg: 'p-6',
        xl: 'p-8',
      },
      // v2 es plano (shadows = [] en todos los nodos Figma). La API se conserva
      // por compatibilidad con las pantallas pero no aplica sombra alguna.
      elevation: {
        none: '',
        sm: 'shadow-none',
        md: 'shadow-none',
        lg: 'shadow-none',
      },
      // Radio suave (no pill). Usa la escala de radios; la card mantiene esquinas
      // redondeadas discretas coherentes con v2.
      radius: {
        md: 'rounded-md',
        lg: 'rounded-lg',
        xl: 'rounded-xl',
      },
      interactive: {
        true: [
          'cursor-pointer transition-colors duration-200',
          'hover:border-[var(--color-border-checkbox)]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
        ],
        false: '',
      },
    },
    defaultVariants: {
      padding: 'md',
      elevation: 'sm',
      radius: 'lg',
      interactive: false,
    },
  },
);

export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardStyles> {}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(function Card(
  { className, padding, elevation, radius, interactive, ...rest },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(cardStyles({ padding, elevation, radius, interactive }), className)}
      {...rest}
    />
  );
});

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function CardHeader({ className, ...rest }, ref) {
    return <div ref={ref} className={cn('flex flex-col gap-1', className)} {...rest} />;
  },
);

export const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(function CardTitle({ className, ...rest }, ref) {
  return (
    <h3
      ref={ref}
      className={cn(
        'text-base font-semibold leading-tight text-[var(--color-text-strong)]',
        'font-[family-name:var(--font-display)]',
        className,
      )}
      {...rest}
    />
  );
});

export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(function CardDescription({ className, ...rest }, ref) {
  return (
    <p
      ref={ref}
      className={cn(
        'text-sm text-[var(--color-text-muted)]',
        'font-[family-name:var(--font-body)]',
        className,
      )}
      {...rest}
    />
  );
});

export const CardBody = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function CardBody({ className, ...rest }, ref) {
    return <div ref={ref} className={cn('flex flex-col gap-3', className)} {...rest} />;
  },
);

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function CardFooter({ className, ...rest }, ref) {
    return (
      <div
        ref={ref}
        className={cn(
          'flex items-center justify-end gap-2 border-t border-[var(--color-border-soft)] pt-3 mt-3',
          className,
        )}
        {...rest}
      />
    );
  },
);
