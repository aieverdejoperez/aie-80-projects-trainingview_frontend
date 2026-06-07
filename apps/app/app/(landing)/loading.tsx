import { Spinner } from '@/shared/ui';

// Loading boundary del área pública (landing). Feedback instantáneo al navegar
// entre páginas de contenido mientras llega el RSC (evita blanco percibido).
export default function Loading() {
  return (
    <div
      className="flex min-h-[60vh] w-full items-center justify-center"
      role="status"
      aria-live="polite"
    >
      <Spinner size="lg" aria-label="Cargando contenido" />
    </div>
  );
}
