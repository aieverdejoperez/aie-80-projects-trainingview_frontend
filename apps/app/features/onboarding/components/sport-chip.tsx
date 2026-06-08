'use client';

import { SportIcon } from '@/components/ui/sport-icon';
import type { SportEntry } from '@/lib/onboarding/sports-catalog';
import { cn } from '@/shared/utils/cn';
import { Check, Crown } from 'lucide-react';

// CMP-R004.C020-OBR-SportChip — chip de deporte con border-left 4px en color sport.
// Estados: default, selected, primary (corona). Multi-select con click; primary = first selected.
// Presentacional puro — migrado de components/onboarding/sport-chip.tsx (TV-526).

interface SportChipProps {
  sport: SportEntry;
  label: string;
  selected: boolean;
  isPrimary: boolean;
  onToggle: () => void;
  onMakePrimary?: () => void;
}

export function SportChip({
  sport,
  label,
  selected,
  isPrimary,
  onToggle,
  onMakePrimary,
}: SportChipProps) {
  return (
    <div
      className={cn(
        'group relative flex items-center gap-3 rounded-[var(--radius-lg)] border bg-[color:var(--color-surface)] px-4 py-3 transition',
        'focus-within:ring-2 focus-within:ring-[color:var(--color-primary)] focus-within:ring-offset-1',
        selected
          ? 'border-[color:var(--color-primary)] shadow-[var(--shadow-md)]'
          : 'border-[color:var(--color-border)] hover:border-[color:var(--color-primary)]/55 hover:bg-[color:var(--color-primary-soft)]/35',
      )}
      style={{ borderLeftColor: sport.cssVar, borderLeftWidth: 4 }}
      data-component-id={`CMP-R004.C020-OBR-SportChip-${sport.slug}`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={selected}
        className="flex flex-1 items-center gap-3 text-left focus:outline-none"
      >
        <span
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] transition',
            selected
              ? 'text-[color:var(--color-text-strong)]'
              : 'text-[color:var(--color-text-muted)] group-hover:text-[color:var(--color-text-strong)]',
          )}
          style={{
            background: selected
              ? `color-mix(in oklch, ${sport.cssVar} 16%, var(--color-surface))`
              : 'var(--color-surface-muted)',
          }}
        >
          <SportIcon sport={sport.slug} size={28} fill />
        </span>
        <span className="flex flex-col">
          <span
            className={cn(
              'text-base font-semibold transition',
              selected
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text)] group-hover:text-[color:var(--color-text-strong)]',
            )}
          >
            {label}
          </span>
          {isPrimary && (
            <span
              className="font-mono text-2xs uppercase tracking-widest"
              style={{ color: sport.cssVar }}
            >
              <Crown size={11} className="mr-1 inline-block" aria-hidden="true" />
              Principal
            </span>
          )}
        </span>
      </button>

      {selected && (
        <div className="flex items-center gap-2">
          {!isPrimary && onMakePrimary && (
            <button
              type="button"
              onClick={onMakePrimary}
              className="rounded-[var(--radius-sm)] px-2 py-1 text-2xs font-medium text-[color:var(--color-text-muted)] transition hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              aria-label={`Marcar ${label} como principal`}
            >
              Hacer principal
            </button>
          )}
          <span
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[var(--color-on-primary)]"
            aria-hidden="true"
          >
            <Check size={12} strokeWidth={3} />
          </span>
        </div>
      )}
    </div>
  );
}
