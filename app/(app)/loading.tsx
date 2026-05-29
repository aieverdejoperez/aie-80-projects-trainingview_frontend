// Streaming fallback para el route group (app) — atletas + coaches.
// Renderiza mientras el server compone /inicio, /planning/*, /monitoring/*,
// /negocio/*, /social-training/*, /train-link/*, /settings/*, /perfil/*,
// /marketplace, /feed, /mensajes. Mejora el TTFB percibido en navegaciones
// internas: el shell aparece de inmediato y el contenido streamea encima.

import { Spinner } from '@/shared/ui';

export default function AppLoading() {
  return (
    <div
      className="flex min-h-[60vh] items-center justify-center"
      role="status"
      aria-label="Cargando"
    >
      <Spinner size="lg" />
    </div>
  );
}
