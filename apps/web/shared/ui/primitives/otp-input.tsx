'use client';

// OtpInput — N-digit one-time-code primitive.
//
// Una sola fila de N inputs de 1 caracter cada uno (default N=6). Auto-avance,
// paste handler, backspace navega atrás. Único campo del primer input con
// `autoComplete="one-time-code"` para el iOS keyboard hint.

import {
  type ClipboardEvent,
  type KeyboardEvent,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';

import { cn } from '@/shared/utils/cn';

export interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  onComplete?: (value: string) => void;
  length?: number;
  invalid?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  'aria-describedby'?: string;
}

export const OtpInput = forwardRef<HTMLInputElement, OtpInputProps>(function OtpInput(
  {
    value,
    onChange,
    onComplete,
    length = 6,
    invalid,
    disabled,
    autoFocus,
    'aria-describedby': ariaDescribedBy,
  },
  ref,
) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const firstInputRef = useRef<HTMLInputElement | null>(null);
  useImperativeHandle(ref, () => firstInputRef.current as HTMLInputElement);

  useEffect(() => {
    if (autoFocus) firstInputRef.current?.focus();
  }, [autoFocus]);

  const chars = value.padEnd(length, ' ').split('').slice(0, length);

  function updateAt(index: number, char: string) {
    const next = chars
      .map((c, i) => (i === index ? char : c))
      .join('')
      .trim();
    onChange(next);
    if (next.length === length && onComplete) onComplete(next);
  }

  function focusAt(index: number) {
    const el = inputsRef.current[index];
    if (el) {
      el.focus();
      el.select();
    }
  }

  function handleKey(index: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (chars[index]?.trim()) {
        updateAt(index, '');
      } else if (index > 0) {
        focusAt(index - 1);
        updateAt(index - 1, '');
      }
      e.preventDefault();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      focusAt(index - 1);
      e.preventDefault();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      focusAt(index + 1);
      e.preventDefault();
    } else if (/^\d$/.test(e.key)) {
      updateAt(index, e.key);
      if (index < length - 1) focusAt(index + 1);
      e.preventDefault();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    const text = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!text) return;
    onChange(text);
    if (text.length === length && onComplete) onComplete(text);
    focusAt(Math.min(text.length, length - 1));
    e.preventDefault();
  }

  return (
    <div className="flex gap-3" role="group" aria-describedby={ariaDescribedBy}>
      {Array.from({ length }).map((_, i) => {
        const filled = Boolean(chars[i]?.trim());
        return (
          <input
            key={i}
            ref={(el) => {
              inputsRef.current[i] = el;
              if (i === 0) firstInputRef.current = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            value={chars[i]?.trim() ?? ''}
            disabled={disabled}
            // El valor lo lleva `handleKey` (teclado) y `handlePaste` (pegar), no el
            // `onChange`: cada casilla es de un solo carácter y escribir encima de una
            // llena no dispara `change`. React exige el handler en un input controlado.
            onChange={() => {
              /* el valor se gobierna desde handleKey / handlePaste */
            }}
            onKeyDown={(e) => handleKey(i, e)}
            onPaste={handlePaste}
            aria-label={`Dígito ${i + 1} de ${length}`}
            aria-invalid={invalid || undefined}
            // Estilo fiel a Figma CodeBox (9830:339): relleno = lima-soft + borde
            // lima; vacío = gris; activo (focus) = borde lima 2px + lima-soft.
            className={cn(
              'h-14 w-12 rounded-xl border text-center font-[family-name:var(--font-display)] text-xl font-semibold text-[var(--color-text-strong)] outline-none transition',
              filled
                ? 'border-[var(--color-primary)] bg-[var(--color-primary-soft)]'
                : 'border-[var(--color-border-soft)] bg-[var(--color-surface-muted)]',
              'focus:border-2 focus:border-[var(--color-primary)] focus:bg-[var(--color-primary-soft)]',
              invalid &&
                'border-[var(--color-danger)] bg-[var(--color-danger-soft)] focus:border-[var(--color-danger)]',
            )}
          />
        );
      })}
    </div>
  );
});
