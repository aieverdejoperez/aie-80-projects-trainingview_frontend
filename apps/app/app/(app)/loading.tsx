import { Skeleton } from '@/shared/ui';

// Loading boundary del área autenticada — skeleton del contenido (header + grid de
// tarjetas). Next lo muestra al instante (parte del shell prefetcheado por <Link>)
// mientras llega el RSC, sin layout shift ni pantalla en blanco.
const CARD_KEYS = ['a', 'b', 'c', 'd', 'e', 'f'];

export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-6xl px-6 py-8"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Cargando contenido</span>
      <Skeleton className="h-8 w-64 max-w-full" />
      <Skeleton className="mt-3 h-4 w-96 max-w-full" />
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CARD_KEYS.map((k) => (
          <Skeleton key={k} className="h-40 w-full" />
        ))}
      </div>
    </div>
  );
}
