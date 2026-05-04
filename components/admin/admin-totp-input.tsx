'use client';

import { useEffect, useId, useRef } from 'react';
import { cn } from '@/lib/utils/cn';

// CMP-R-admin.C002-AdminTotpInput — 6 cells de 1 dígito navegables con teclado.
// Auto-advance al escribir, backspace retrocede, paste acepta 6 dígitos.
// a11y: aria-label per cell + label compuesta + autoComplete="one-time-code".

interface AdminTotpInputProps {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (full: string) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedById?: string;
  autoFocus?: boolean;
}

const LENGTH = 6;

export function AdminTotpInput({
  value,
  onChange,
  onComplete,
  disabled,
  invalid,
  describedById,
  autoFocus,
}: AdminTotpInputProps) {
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const groupId = useId();

  useEffect(() => {
    if (autoFocus && refs.current[0]) refs.current[0].focus();
  }, [autoFocus]);

  function setValueAt(idx: number, digit: string) {
    const sanitized = digit.replace(/\D/g, '').slice(0, 1);
    const chars = value.padEnd(LENGTH, ' ').split('');
    chars[idx] = sanitized || ' ';
    const next = chars.join('').replace(/\s/g, '').slice(0, LENGTH);
    onChange(next);
    if (sanitized && idx < LENGTH - 1) {
      refs.current[idx + 1]?.focus();
    }
    if (next.length === LENGTH) {
      onComplete?.(next);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>, idx: number) {
    if (e.key === 'Backspace') {
      if (!value[idx] && idx > 0) {
        e.preventDefault();
        const chars = value.split('');
        chars[idx - 1] = '';
        onChange(chars.join(''));
        refs.current[idx - 1]?.focus();
      }
      return;
    }
    if (e.key === 'ArrowLeft' && idx > 0) {
      e.preventDefault();
      refs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < LENGTH - 1) {
      e.preventDefault();
      refs.current[idx + 1]?.focus();
    }
  }

  function handlePaste(e: React.ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, LENGTH);
    if (!text) return;
    e.preventDefault();
    onChange(text);
    const focusIdx = Math.min(text.length, LENGTH - 1);
    refs.current[focusIdx]?.focus();
    if (text.length === LENGTH) onComplete?.(text);
  }

  const cells = Array.from({ length: LENGTH });

  return (
    <div
      className="flex items-center justify-between gap-2"
      role="group"
      aria-labelledby={`${groupId}-label`}
      aria-describedby={describedById}
      data-component-id="CMP-R-admin.C002-AdminTotpInput"
    >
      <span id={`${groupId}-label`} className="sr-only">
        Código TOTP de 6 dígitos
      </span>
      {cells.map((_, idx) => (
        <input
          // biome-ignore lint/suspicious/noArrayIndexKey: cells fijas, índice estable
          key={idx}
          ref={(el) => {
            refs.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          maxLength={1}
          pattern="\d"
          value={value[idx] ?? ''}
          disabled={disabled}
          aria-invalid={invalid}
          aria-label={`Dígito ${idx + 1} de 6`}
          onChange={(e) => setValueAt(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(e, idx)}
          onPaste={handlePaste}
          onFocus={(e) => e.target.select()}
          className={cn(
            'h-14 w-12 rounded-md border bg-[color:var(--color-surface)] text-center font-mono text-[22px] font-semibold tracking-tight outline-none ring-2 ring-transparent transition-all',
            invalid
              ? 'border-[color:var(--color-primary-deep)] text-[color:var(--color-text-strong)]'
              : 'border-[color:var(--color-border)] text-[color:var(--color-text-strong)] focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)]',
            disabled && 'opacity-60',
          )}
        />
      ))}
    </div>
  );
}
