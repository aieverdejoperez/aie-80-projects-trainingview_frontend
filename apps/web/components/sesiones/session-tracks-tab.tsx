import { SessionTabPlaceholder } from '@/components/sesiones/session-tab-placeholder';
import { Route } from 'lucide-react';

export function SessionTracksTab() {
  return (
    <SessionTabPlaceholder
      variant="embedded"
      title="Tracks · rutas y circuitos"
      description="Asigna una ruta GPX al bloque correspondiente. Se sincroniza automáticamente con los rangos de altimetría / segmentos."
      icon={<Route className="h-6 w-6" aria-hidden />}
      ctaLabel="Importar GPX"
      bullets={[
        'Mis rutas guardadas + Strava segments.',
        'Renderizado mapa + perfil altimétrico.',
        'Vinculación automática a bloques de carrera / ciclismo.',
      ]}
    />
  );
}
