// Label — pairs with Input via FormField. Standalone usable when a custom
// composite is built. Renders a real <label> so click-to-focus works.

import * as React from 'react';

import { cn } from '@/shared/utils/cn';

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  /** Show an asterisk for required fields (visual only — required is on the input). */
  required?: boolean;
}

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(function Label(
  { className, required, children, ...rest },
  ref,
) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: primitiva genérica del DS; el caller pasa htmlFor o anida input via FormField
    <label
      ref={ref}
      className={cn(
        'inline-flex items-center gap-1 text-xs font-semibold text-[var(--color-text)]',
        'select-none',
        className,
      )}
      {...rest}
    >
      {children}
      {required && (
        <span aria-hidden="true" className="text-[var(--color-danger)]">
          *
        </span>
      )}
    </label>
  );
});
