import { AutoSkeleton } from '@shared/ui';

// Fallback de carga del ÁREA DE CONTENIDO del backoffice. La sidebar + top-header
// viven en `app/admin/layout.tsx` (persistente), así que este loading se pinta
// SOLO dentro del main, mientras la sección activa compone. Simula un header de
// página + una fila de métricas + una tabla/lista para evitar layout shift.

export default function AdminContentLoading() {
  return (
    <div
      className="flex w-full flex-col gap-6"
      role="status"
      aria-busy="true"
      aria-label="Cargando sección"
    >
      {/* Header de página */}
      <AutoSkeleton variant="text" lines={2} className="max-w-xs" />

      {/* Fila de métricas / cards */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <AutoSkeleton key={i} variant="card" lines={3} />
        ))}
      </div>

      {/* Bloque tabla / lista */}
      <AutoSkeleton variant="table" rows={6} cols={5} />
    </div>
  );
}
