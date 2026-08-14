import { cn } from '@/shared/utils/cn';
import type React from 'react';
import { Skeleton } from './skeleton';

export interface AutoSkeletonProps {
  /** Variante del esqueleto visual */
  variant?: 'auto' | 'card' | 'table' | 'list' | 'text' | 'profile' | 'form' | 'calendar';
  /** Número de líneas de texto para variantes text/card */
  lines?: number;
  /** Número de elementos para variantes list/form */
  items?: number;
  /** Número de filas para variante table */
  rows?: number;
  /** Número de columnas para variante table */
  cols?: number;
  /** Clases CSS adicionales */
  className?: string;
  /** Si está cargando. Si es false y se pasa children, renderiza children. */
  loading?: boolean;
  /** Contenido real a renderizar cuando finaliza la carga */
  children?: React.ReactNode;
}

export function AutoSkeleton({
  variant = 'text',
  lines = 3,
  items = 3,
  rows = 4,
  cols = 3,
  className,
  loading = true,
  children,
}: AutoSkeletonProps) {
  if (!loading && children) {
    return <>{children}</>;
  }

  if (variant === 'calendar') {
    return (
      // biome-ignore lint/a11y/useSemanticElements: role="status" en div es idiomático para loading skeleton
      <div
        role="status"
        aria-label="Cargando calendario..."
        className={cn(
          'w-full space-y-4 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[var(--color-surface)] p-6 shadow-xs',
          className,
        )}
      >
        <div className="flex items-center justify-between pb-3 border-b border-[color:var(--color-border-soft)]">
          <div className="flex items-center gap-3">
            <Skeleton className="h-7 w-44 rounded-lg" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        </div>
        <div className="grid grid-cols-7 gap-3">
          {Array.from({ length: 7 }).map((_, c) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton array
            <Skeleton key={`ch-${c}`} className="h-4 w-full rounded" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-3 pt-2">
          {Array.from({ length: 14 }).map((_, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton array
            <div
              key={`cc-${i}`}
              className="space-y-2 p-3 rounded-xl border border-[color:var(--color-border-soft)]/60 bg-[var(--color-surface-card)]"
            >
              <Skeleton className="h-4 w-8 rounded" />
              <Skeleton className="h-10 w-full rounded-lg" />
              {i % 2 === 0 && <Skeleton className="h-8 w-3/4 rounded-lg" />}
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (variant === 'profile') {
    return (
      <div
        role="status"
        aria-label="Cargando perfil..."
        className={cn(
          'flex flex-col items-center gap-4 p-6 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[var(--color-surface-card)]',
          className,
        )}
      >
        <Skeleton className="size-20 rounded-full" />
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-4 w-60" />
        <div className="w-full mt-4 space-y-2">
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
        </div>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div
        role="status"
        aria-label="Cargando contenido..."
        className={cn(
          'p-5 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[var(--color-surface-card)] space-y-3.5',
          className,
        )}
      >
        <Skeleton className="h-5 w-2/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        {lines > 3 && <Skeleton className="h-4 w-3/5" />}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div
        role="status"
        aria-label="Cargando tabla..."
        className={cn(
          'w-full space-y-2.5 border border-[color:var(--color-border-soft)] rounded-[var(--radius-lg)] p-4 bg-[var(--color-surface-card)]',
          className,
        )}
      >
        <div className="flex gap-4 pb-3 border-b border-[color:var(--color-border-soft)]">
          {Array.from({ length: cols }).map((_, c) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton array
            <Skeleton key={`h-${c}`} className="h-4 flex-1" />
          ))}
        </div>
        {Array.from({ length: rows }).map((_, r) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton array
          <div
            key={`r-${r}`}
            className="flex gap-4 py-2 border-b border-[color:var(--color-border-soft)]/50 last:border-b-0"
          >
            {Array.from({ length: cols }).map((_, c) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton array
              <Skeleton key={`c-${r}-${c}`} className="h-3.5 flex-1" />
            ))}
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'list') {
    return (
      <div role="status" aria-label="Cargando lista..." className={cn('space-y-3', className)}>
        {Array.from({ length: items }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton array
          <div
            key={`item-${i}`}
            className="flex items-center gap-3.5 p-3.5 rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] bg-[var(--color-surface-card)]"
          >
            <Skeleton className="size-10 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'form') {
    return (
      <div role="status" aria-label="Cargando formulario..." className={cn('space-y-4', className)}>
        {Array.from({ length: items }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: static skeleton array
          <div key={`field-${i}`} className="space-y-2">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-10 w-full rounded-[var(--radius-md)]" />
          </div>
        ))}
      </div>
    );
  }

  // Variant 'text' o 'auto' por defecto
  return (
    <div role="status" aria-label="Cargando datos..." className={cn('space-y-2', className)}>
      {Array.from({ length: lines }).map((_, i) => (
        <Skeleton
          key={`line-${i}`}
          className={cn('h-4', i === lines - 1 && lines > 1 ? 'w-3/4' : 'w-full')}
        />
      ))}
    </div>
  );
}

AutoSkeleton.Card = (props: Omit<AutoSkeletonProps, 'variant'>) => (
  <AutoSkeleton variant="card" {...props} />
);
AutoSkeleton.Table = (props: Omit<AutoSkeletonProps, 'variant'>) => (
  <AutoSkeleton variant="table" {...props} />
);
AutoSkeleton.List = (props: Omit<AutoSkeletonProps, 'variant'>) => (
  <AutoSkeleton variant="list" {...props} />
);
AutoSkeleton.Text = (props: Omit<AutoSkeletonProps, 'variant'>) => (
  <AutoSkeleton variant="text" {...props} />
);
AutoSkeleton.Profile = (props: Omit<AutoSkeletonProps, 'variant'>) => (
  <AutoSkeleton variant="profile" {...props} />
);
AutoSkeleton.Form = (props: Omit<AutoSkeletonProps, 'variant'>) => (
  <AutoSkeleton variant="form" {...props} />
);
AutoSkeleton.Calendar = (props: Omit<AutoSkeletonProps, 'variant'>) => (
  <AutoSkeleton variant="calendar" {...props} />
);
