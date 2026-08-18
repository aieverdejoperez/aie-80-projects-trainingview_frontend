import type { LucideIcon } from 'lucide-react';

import { cn } from '@/shared/utils/cn';

// CMP-R004.C001-OBR-ValueProp — bullet de valor del Welcome.
// Presentacional puro — migrado de components/onboarding/value-prop.tsx (TV-526).

interface ValuePropProps {
  icon: LucideIcon;
  title: string;
  body: string;
  delay?: 1 | 2 | 3 | 4;
}

export function ValueProp({ icon: Icon, title, body, delay = 1 }: ValuePropProps) {
  return (
    <div
      className={cn(
        'tv-fade-up flex items-start gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 transition hover:border-[color:var(--color-primary)]/45 hover:shadow-[var(--shadow-sm)]',
        `tv-stagger-${delay}`,
      )}
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-sm)]"
        style={{
          background: 'color-mix(in oklch, var(--color-accent) 14%, var(--color-surface))',
        }}
      >
        <Icon size={16} className="text-[color:var(--color-accent)]" aria-hidden="true" />
      </span>
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-semibold text-[color:var(--color-text-strong)]">{title}</span>
        <span className="text-xs leading-normal text-[color:var(--color-text-muted)]">{body}</span>
      </div>
    </div>
  );
}
