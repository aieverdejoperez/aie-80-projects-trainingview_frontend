// FormField — composite of Label + Input + ErrorText + HintText.
// Single ergonomic API for every form row. Driven by react-hook-form when used
// via `useTypedForm` (see shared/forms/, pending PR #4c), or standalone via the
// `name`/`error` props.
//
// Spec: shared/design/DESIGN.md §2.4 and §11.

import * as React from 'react';

import { cn } from '@/shared/utils/cn';

import { Input, type InputProps } from '../primitives/input';
import { Label } from '../primitives/label';

export interface FormFieldProps extends Omit<InputProps, 'id'> {
  /** Unique field id — used for label htmlFor + ARIA description ids. */
  name: string;
  /** Visible label text. */
  label: string;
  /** Mark field as required (visual + aria-required). */
  required?: boolean;
  /** Helper text under the field — hidden when an error is shown. */
  hint?: string;
  /** Error message — when present, the field switches to the error state. */
  error?: string;
  /** Wrapper className. */
  containerClassName?: string;
}

export const FormField = React.forwardRef<HTMLInputElement, FormFieldProps>(function FormField(
  { name, label, required, hint, error, className, containerClassName, ...inputProps },
  ref,
) {
  // Hint se oculta cuando hay error → aria-describedby NO debe referirlo.
  const hintId = hint && !error ? `${name}-hint` : undefined;
  const errorId = error ? `${name}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || inputProps['aria-describedby'];

  return (
    <div className={cn('flex flex-col gap-1.5', containerClassName)}>
      <Label htmlFor={name} required={required}>
        {label}
      </Label>
      <Input
        ref={ref}
        id={name}
        name={name}
        aria-describedby={describedBy || undefined}
        aria-required={required || undefined}
        invalid={!!error}
        className={className}
        {...inputProps}
      />
      {hint && !error && (
        <span id={hintId} className="text-xs text-[var(--color-text-muted)]">
          {hint}
        </span>
      )}
      {error && (
        <span id={errorId} role="alert" className="text-xs font-medium text-[var(--color-danger)]">
          {error}
        </span>
      )}
    </div>
  );
});
