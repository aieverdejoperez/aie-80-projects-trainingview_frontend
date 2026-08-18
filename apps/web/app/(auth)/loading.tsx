import { Skeleton } from '@/shared/ui';

// Loading boundary del área de autenticación — skeleton de la tarjeta de login
// (marca + título + campos + CTA). Feedback instantáneo al navegar entre pantallas.
const FIELD_KEYS = ['email', 'password'];

export default function Loading() {
  return (
    <div
      className="flex min-h-[70vh] w-full items-center justify-center px-6"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Cargando</span>
      <div className="w-full max-w-sm">
        <Skeleton className="mx-auto h-10 w-10 rounded-full" />
        <Skeleton className="mx-auto mt-6 h-7 w-48 max-w-full" />
        <Skeleton className="mx-auto mt-2 h-4 w-64 max-w-full" />
        <div className="mt-8 flex flex-col gap-4">
          {FIELD_KEYS.map((k) => (
            <Skeleton key={k} className="h-11 w-full rounded-[var(--radius-pill)]" />
          ))}
          <Skeleton className="mt-2 h-11 w-full rounded-[var(--radius-pill)]" />
        </div>
      </div>
    </div>
  );
}
