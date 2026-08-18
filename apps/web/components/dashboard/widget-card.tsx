import { cn } from '@/lib/utils/cn';
import { Icon, type IconName } from '@/shared/ui';
import { Card, Heading, Text } from '@/shared/ui';
import type { ReactNode } from 'react';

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
    <Card
      padding="none"
      className={cn(
        'flex flex-col border-[color:var(--color-border)] bg-[color:var(--color-surface)]',
        className,
      )}
    >
      <header className="flex items-center gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-4">
        {icon && (
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]">
            <Icon name={icon as IconName} size={15} />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <Heading
            level={3}
            className="truncate text-base font-semibold tracking-normal text-[color:var(--color-text)]"
          >
            {title}
          </Heading>
          {subtitle && (
            <Text tone="muted" className="truncate text-xs">
              {subtitle}
            </Text>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </header>
      <div className="flex-1 p-5">{children}</div>
    </Card>
  );
}
