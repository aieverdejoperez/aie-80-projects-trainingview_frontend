// Streaming fallback para el route group (landing) — páginas públicas
// marketing (/, /pricing, /features, /faq, /empresa, /contact, /soporte,
// /blog, /casos, /press, /carreras, /siku, /legal). Suele ser estático
// pero el fallback ayuda en navegaciones cliente entre páginas de la
// landing con hero pesados.

import { Spinner } from '@/shared/ui';

export default function LandingLoading() {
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
