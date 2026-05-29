// Streaming fallback para el route group (onboarding) — wizard atleta
// post-registro (R004). Mantiene la barra de progreso del wizard visible
// mientras el siguiente step compone, sin reset de animación entre pasos.

import { Spinner } from '@/shared/ui';

export default function OnboardingLoading() {
  return (
    <div
      className="flex min-h-[50vh] items-center justify-center"
      role="status"
      aria-label="Cargando"
    >
      <Spinner size="md" />
    </div>
  );
}
