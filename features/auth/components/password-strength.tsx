'use client';

// PasswordStrengthMeter — visual de 4 segmentos + label de fortaleza.
//
// Heurística local (length + variety). Backend valida con zxcvbn ≥60 al submit
// real (ver CLAUDE.md §6). Recibe labels como prop — view puro sin i18n providers.

import { cn } from '@/shared/utils/cn';

export type PasswordStrength = 0 | 1 | 2 | 3 | 4;

export function evaluatePassword(password: string): PasswordStrength {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 4) as PasswordStrength;
}

export interface PasswordStrengthLabels {
  weak: string;
  fair: string;
  good: string;
  strong: string;
}

const DEFAULT_LABELS: PasswordStrengthLabels = {
  weak: 'Débil',
  fair: 'Aceptable',
  good: 'Buena',
  strong: 'Fuerte',
};

interface PasswordStrengthMeterProps {
  password: string;
  labels?: PasswordStrengthLabels;
}

const SEGMENT_COLORS = [
  'bg-[var(--color-border)]',
  'bg-[var(--color-danger)]',
  'bg-[var(--color-warn)]',
  'bg-[var(--color-info)]',
  'bg-[var(--color-success)]',
];

const TEXT_COLORS = [
  'text-[var(--color-text-faint)]',
  'text-[var(--color-danger)]',
  'text-[var(--color-warn)]',
  'text-[var(--color-info)]',
  'text-[var(--color-success)]',
];

export function PasswordStrengthMeter({
  password,
  labels = DEFAULT_LABELS,
}: PasswordStrengthMeterProps) {
  if (!password) return null;
  const score = evaluatePassword(password);
  const orderedLabels = ['', labels.weak, labels.fair, labels.good, labels.strong];

  return (
    <div className="flex flex-col gap-1.5" data-component-id="CMP-R002.C006-AUTH-PasswordStrength">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={cn(
              'h-1 flex-1 rounded-full transition',
              segment <= score ? SEGMENT_COLORS[score] : 'bg-[var(--color-border)]',
            )}
          />
        ))}
      </div>
      <span className={cn('text-[11px] font-medium', TEXT_COLORS[score])} aria-live="polite">
        {orderedLabels[score]}
      </span>
    </div>
  );
}
