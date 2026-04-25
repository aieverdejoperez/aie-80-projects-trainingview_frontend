import type { ReactNode } from 'react';
import { Icon, type IconName } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';

interface WidgetCardProps {
  title: string;
  subtitle?: string;
  icon?: IconName | string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function WidgetCard({
  title,
  subtitle,
  icon,
  actions,
  children,
  className,
}: WidgetCardProps) {
  return (
    <article
      className={cn(
        'flex flex-col rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)]',
        className,
      )}
      data-component-id="CMP-R07-DASH-WidgetCard"
    >
      <header className="flex items-center gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-4">
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]">
            <Icon name={icon} size={15} />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate text-[14.5px] font-semibold tracking-[-0.01em] text-[color:var(--color-text)]">
            {title}
          </h3>
          {subtitle && (
            <p className="truncate text-[12px] text-[color:var(--color-text-muted)]">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      <div className="flex-1 p-5">{children}</div>
    </article>
  );
}
