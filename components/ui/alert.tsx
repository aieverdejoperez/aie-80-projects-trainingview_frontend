import { cn } from '@/lib/utils/cn';
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react';
import type { ReactNode } from 'react';

type AlertTone = 'danger' | 'warn' | 'success' | 'info';

interface AlertProps {
  tone?: AlertTone;
  title?: string;
  children: ReactNode;
  className?: string;
}

const palette: Record<AlertTone, { bg: string; border: string; text: string; icon: typeof Info }> =
  {
    danger: {
      bg: 'bg-[rgb(255,235,235)]',
      border: 'border-[color:var(--color-danger)]',
      text: 'text-[color:var(--color-danger)]',
      icon: XCircle,
    },
    warn: {
      bg: 'bg-[rgb(255,244,220)]',
      border: 'border-[color:var(--color-warn)]',
      text: 'text-[rgb(146,64,14)]',
      icon: AlertTriangle,
    },
    success: {
      bg: 'bg-[rgb(230,248,240)]',
      border: 'border-[color:var(--color-success)]',
      text: 'text-[rgb(6,95,70)]',
      icon: CheckCircle2,
    },
    info: {
      bg: 'bg-[color:var(--color-primary-soft)]',
      border: 'border-[color:var(--color-primary)]',
      text: 'text-[color:var(--color-primary-deep)]',
      icon: Info,
    },
  };

export function Alert({ tone = 'info', title, children, className }: AlertProps) {
  const { bg, border, text, icon: Icon } = palette[tone];
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-3 rounded-[var(--radius-md)] border px-3.5 py-3 text-[13px] leading-[1.4]',
        bg,
        border,
        text,
        className,
      )}
    >
      <Icon size={18} className="mt-0.5 shrink-0" />
      <div className="flex flex-col gap-0.5">
        {title && <span className="font-semibold">{title}</span>}
        <span>{children}</span>
      </div>
    </div>
  );
}
