import { cn } from '@/lib/utils/cn';
import type { ReactNode } from 'react';

interface StatCardProps {
  label: string;
  value: ReactNode;
  delta?: string;
  deltaTone?: 'up' | 'down' | 'neutral';
}

export function StatCard({ label, value, delta, deltaTone = 'up' }: StatCardProps) {
  return (
    <article
      className="relative rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-[22px] pb-5 pt-[22px]"
      data-component-id="CMP-R07-DASH-StatCard"
    >
      <span
        className="absolute left-[22px] right-[22px] top-0 h-px opacity-25"
        style={{
          background: 'linear-gradient(90deg, var(--color-primary), transparent 60%)',
        }}
        aria-hidden="true"
      />
      <div className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="font-[family-name:var(--font-display)] text-[40px] font-normal leading-none tracking-[-0.025em] text-[color:var(--color-text-strong)]">
        {value}
      </div>
      {delta && (
        <div
          className={cn(
            'mt-2 font-mono text-[12px]',
            deltaTone === 'down' && 'text-[color:var(--color-danger)]',
            deltaTone === 'up' && 'text-[color:var(--color-success)]',
            deltaTone === 'neutral' && 'text-[color:var(--color-text-muted)]',
          )}
        >
          {delta}
        </div>
      )}
    </article>
  );
}
