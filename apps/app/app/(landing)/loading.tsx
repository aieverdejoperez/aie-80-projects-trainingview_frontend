import { Skeleton } from '@/shared/ui';

// Loading boundary del área pública — skeleton de hero + sección de tarjetas.
// Feedback instantáneo al navegar entre páginas de contenido.
const CARD_KEYS = ['a', 'b', 'c'];

export default function Loading() {
  return (
    <div
      className="mx-auto w-full max-w-6xl px-6 py-16"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Cargando</span>
      <Skeleton className="mx-auto h-12 w-3/4 max-w-2xl" />
      <Skeleton className="mx-auto mt-4 h-5 w-2/3 max-w-xl" />
      <div className="mx-auto mt-8 flex justify-center gap-3">
        <Skeleton className="h-11 w-36 rounded-[var(--radius-pill)]" />
        <Skeleton className="h-11 w-36 rounded-[var(--radius-pill)]" />
      </div>
      <div className="mt-16 grid grid-cols-1 gap-6 sm:grid-cols-3">
        {CARD_KEYS.map((k) => (
          <Skeleton key={k} className="h-48 w-full" />
        ))}
      </div>
    </div>
  );
}
