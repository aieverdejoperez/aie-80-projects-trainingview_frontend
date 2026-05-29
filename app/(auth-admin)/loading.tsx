// Streaming fallback para el route group (auth-admin) — backoffice interno
// TrainingView (/admin/*). Mantiene la sidebar visible mientras la pantalla
// activa compone, especialmente útil en pantallas grandes (users, moderation,
// audit, billing, kyc) que cargan tablas o gráficos.

import { Spinner } from '@/shared/ui';

export default function AuthAdminLoading() {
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
