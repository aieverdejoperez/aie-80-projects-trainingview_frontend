import { cn } from '@/shared/utils/cn';

// Skeleton — bloque de carga animado (placeholder de contenido). Más profesional
// que un spinner: sugiere la forma del contenido que va a llegar, sin layout shift.
// Color por token (--color-surface-muted), forma vía className. aria-hidden: es
// puramente visual; el estado de carga lo anuncia el contenedor (role=status).

interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'animate-pulse rounded-[var(--radius-md)] bg-[var(--color-surface-muted)]',
        className,
      )}
    />
  );
}
