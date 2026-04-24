import type { ReactNode } from 'react';

export function Divider({ children }: { children?: ReactNode }) {
  if (!children) {
    return <hr className="border-t border-[color:var(--color-border)]" />;
  }
  return (
    <div className="flex items-center gap-3 text-[12px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
      <span className="h-px flex-1 bg-[color:var(--color-border)]" />
      <span>{children}</span>
      <span className="h-px flex-1 bg-[color:var(--color-border)]" />
    </div>
  );
}
