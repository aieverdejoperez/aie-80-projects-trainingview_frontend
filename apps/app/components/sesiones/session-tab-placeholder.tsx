'use client';

// CMP-R012.C001-EDITOR-TabPlaceholder — placeholder para tabs no implementados
// (Activity, Exercises, Tracks, Report). Diseñado para no romper la jerarquía visual.

import { cn } from '@/lib/utils/cn';
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';

interface Props {
  title: string;
  description: string;
  icon: ReactNode;
  ctaLabel?: string;
  bullets?: ReadonlyArray<string>;
  variant?: 'standalone' | 'embedded';
}

export function SessionTabPlaceholder({
  title,
  description,
  icon,
  ctaLabel,
  bullets,
  variant = 'standalone',
}: Props) {
  return (
    <section
      data-component-id="CMP-R012.C001-EDITOR-TabPlaceholder"
      className={cn(
        'relative flex min-h-[420px] flex-col items-center justify-center overflow-hidden px-6 py-10 text-center',
        variant === 'standalone' &&
          'rounded-[var(--radius-xl)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)]',
      )}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(circle at 20% 0%, color-mix(in oklch, var(--color-primary) 8%, transparent), transparent 50%), radial-gradient(circle at 100% 100%, color-mix(in oklch, var(--color-accent) 6%, transparent), transparent 50%)',
        }}
        aria-hidden
      />
      <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
        {icon}
      </div>
      <h3 className="relative mt-4 text-lg font-semibold tracking-tight text-[color:var(--color-text-strong)]">
        {title}
      </h3>
      <p className="relative mt-2 max-w-[460px] text-sm text-[color:var(--color-text-muted)] leading-relaxed">
        {description}
      </p>
      {bullets && bullets.length > 0 && (
        <ul className="relative mt-4 grid w-full max-w-[520px] gap-1.5 text-left text-xs text-[color:var(--color-text)]">
          {bullets.map((b) => (
            <li key={b} className="flex items-start gap-2">
              <span
                className="mt-1 inline-block h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--color-primary)]"
                aria-hidden
              />
              <span>{b}</span>
            </li>
          ))}
        </ul>
      )}
      {ctaLabel && (
        <button
          type="button"
          className="relative mt-6 flex items-center gap-2 rounded-full bg-[color:var(--color-primary)] px-4 py-2 text-sm font-semibold text-[var(--color-text-strong)] shadow-[var(--shadow-cta)] transition-[transform,background-color] hover:bg-[color:var(--color-primary-deep)] active:scale-[0.97]"
        >
          {ctaLabel}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </button>
      )}
    </section>
  );
}
