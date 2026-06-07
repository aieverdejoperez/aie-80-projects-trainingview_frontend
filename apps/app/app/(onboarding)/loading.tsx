import { Spinner } from '@/shared/ui';

// Loading boundary del flujo de onboarding. Feedback instantáneo al pasar de paso
// mientras llega el RSC (evita blanco percibido).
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
