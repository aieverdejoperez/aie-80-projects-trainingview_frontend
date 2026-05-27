// Root-level streaming fallback del backoffice app (apps/backoffice/, puerto :3200).
// Rendered by Next.js while the matched route's server work is in flight.
// Mantiene la sidebar visible mientras la pantalla activa compone, especialmente
// útil en pantallas grandes (users, moderation, audit, billing, kyc) que cargan
// tablas o gráficos.

import { Spinner } from '@/shared/ui';

export default function RootLoading() {
  return (
    <div
      className="flex min-h-[200px] items-center justify-center"
      role="status"
      aria-label="Cargando"
    >
      <Spinner size="lg" />
    </div>
  );
}
