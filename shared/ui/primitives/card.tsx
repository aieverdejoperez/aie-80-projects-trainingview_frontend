// Card — surface container. Composes via subcomponents (Header, Title, Body, Footer)
// so feature code never owns layout decisions.
//
// Spec: shared/design/DESIGN.md §2.3.

import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'

import { cn } from '@/shared/utils/cn'

const cardStyles = cva(
  'flex flex-col bg-[var(--color-surface)] border border-[var(--color-border)]',
  {
    variants: {
      padding: {
        none: '',
        sm: 'p-3',
        md: 'p-4',
        lg: 'p-6',
        xl: 'p-8',
      },
      elevation: {
        none: '',
        sm: 'shadow-[var(--shadow-sm)]',
        md: 'shadow-[var(--shadow-md)]',
        lg: 'shadow-[var(--shadow-lg)]',
      },
      radius: {
        md: 'rounded-md',
        lg: 'rounded-lg',
        xl: 'rounded-xl',
      },
      interactive: {
        true: [
          'cursor-pointer transition-shadow duration-200',
          'hover:shadow-[var(--shadow-md)]',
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
)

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
  )
})

export const CardHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function CardHeader({ className, ...rest }, ref) {
    return <div ref={ref} className={cn('flex flex-col gap-1', className)} {...rest} />
  },
)

export const CardTitle = React.forwardRef<HTMLHeadingElement, React.HTMLAttributes<HTMLHeadingElement>>(
  function CardTitle({ className, ...rest }, ref) {
    return (
      <h3
        ref={ref}
        className={cn(
          'text-base font-semibold leading-tight text-[var(--color-text-strong)]',
          className,
        )}
        {...rest}
      />
    )
  },
)

export const CardDescription = React.forwardRef<HTMLParagraphElement, React.HTMLAttributes<HTMLParagraphElement>>(
  function CardDescription({ className, ...rest }, ref) {
    return (
      <p
        ref={ref}
        className={cn('text-sm text-[var(--color-text-muted)]', className)}
        {...rest}
      />
    )
  },
)

export const CardBody = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function CardBody({ className, ...rest }, ref) {
    return <div ref={ref} className={cn('flex flex-col gap-3', className)} {...rest} />
  },
)

export const CardFooter = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  function CardFooter({ className, ...rest }, ref) {
    return (
      <div
        ref={ref}
        className={cn(
          'flex items-center justify-end gap-2 border-t border-[var(--color-border)] pt-3 mt-3',
          className,
        )}
        {...rest}
      />
    )
  },
)
