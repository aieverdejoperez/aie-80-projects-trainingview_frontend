import { Skeleton } from '@/shared/ui';

// Loading boundary del flujo de onboarding — skeleton del wizard (progreso + título
// + campos + CTA). Feedback instantáneo al pasar de paso.
const LINE_KEYS = ['l1', 'l2', 'l3'];

export default function Loading() {
  return (
    <div
      className="flex min-h-[70vh] w-full items-center justify-center px-6"
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <span className="sr-only">Cargando</span>
      <div className="w-full max-w-lg">
        <Skeleton className="h-1.5 w-full rounded-full" />
        <Skeleton className="mt-8 h-7 w-56 max-w-full" />
        <div className="mt-6 flex flex-col gap-3">
          {LINE_KEYS.map((k) => (
            <Skeleton key={k} className="h-12 w-full" />
          ))}
        </div>
        <Skeleton className="mt-8 h-11 w-40 rounded-[var(--radius-pill)]" />
      </div>
    </div>
  );
}
