'use client';

import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';

// CMP-R002.C006-AUTH-PasswordStrength — heurística ligera (no zxcvbn, demasiado pesado para inline).
// Backend hará la validación real con zxcvbn ≥60 (CLAUDE.md §6 auth spec).
// Dimensiones: 4 segmentos = weak/fair/good/strong, basado en length + variety.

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

interface PasswordStrengthProps {
  password: string;
}

export function PasswordStrengthMeter({ password }: PasswordStrengthProps) {
  const t = useDict(REGISTER_DICTIONARIES);
  const score = evaluatePassword(password);

  const labels = [
    '',
    t.step1.password_strength_weak,
    t.step1.password_strength_fair,
    t.step1.password_strength_good,
    t.step1.password_strength_strong,
  ];
  const colors = [
    'bg-[color:var(--color-border)]',
    'bg-[color:var(--color-danger)]',
    'bg-[color:var(--color-warn)]',
    'bg-[color:var(--color-info)]',
    'bg-[color:var(--color-success)]',
  ];
  const textColors = [
    'text-[color:var(--color-text-faint)]',
    'text-[color:var(--color-danger)]',
    'text-[color:var(--color-warn)]',
    'text-[color:var(--color-info)]',
    'text-[color:var(--color-success)]',
  ];

  if (!password) return null;

  return (
    <div className="flex flex-col gap-1.5" data-component-id="CMP-R002.C006-AUTH-PasswordStrength">
      <div className="flex gap-1" aria-hidden="true">
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={cn(
              'h-1 flex-1 rounded-full transition',
              segment <= score ? colors[score] : 'bg-[color:var(--color-border)]',
            )}
          />
        ))}
      </div>
      <span className={cn('text-[11px] font-medium', textColors[score])} aria-live="polite">
        {labels[score]}
      </span>
    </div>
  );
}
