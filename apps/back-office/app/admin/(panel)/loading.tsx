import { Skeleton } from '@shared/ui';

// Fallback de carga del ÁREA DE CONTENIDO del backoffice. La sidebar + top-header
// viven en `app/admin/layout.tsx` (persistente), así que este loading se pinta
// SOLO dentro del main, mientras la sección activa compone. Simula un header de
// página + una fila de métricas + una tabla/lista para evitar layout shift.
// Tokens únicamente (Skeleton usa --color-surface-muted + animate-pulse).

export default function AdminContentLoading() {
  return (
    <div
      className="flex w-full flex-col gap-4"
      role="status"
      aria-busy="true"
      aria-label="Cargando sección"
    >
      {/* Header de página */}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-3 w-24 rounded-[var(--radius-sm)]" />
        <Skeleton className="h-6 w-64 rounded-[var(--radius-md)]" />
      </div>

      {/* Fila de métricas / cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-[var(--radius-lg)]" />
        ))}
      </div>

      {/* Bloque tabla / lista */}
      <div className="flex flex-col gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
        <Skeleton className="h-8 w-full rounded-[var(--radius-md)]" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-10 w-full rounded-[var(--radius-md)]" />
        ))}
      </div>
    </div>
  );
}
