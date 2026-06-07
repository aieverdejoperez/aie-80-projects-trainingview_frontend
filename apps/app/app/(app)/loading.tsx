import { Spinner } from '@/shared/ui';

// Loading boundary del área autenticada. Next lo muestra al INSTANTE (forma parte
// del shell prefetcheado por <Link>) mientras llega el RSC del servidor, evitando
// la pantalla en blanco percibida al navegar (perf: feedback inmediato en deployed).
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
