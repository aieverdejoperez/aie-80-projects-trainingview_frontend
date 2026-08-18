'use client';

// Pestaña "Trayecto" del editor de sesión.
//
// TAMPOCO monta `SessionDetailTrayectoTab`: ese componente es una maqueta estática al 100 %
// (no recibe ni pide un solo dato). Enseñaba "Circuito Palma – Santa Maria – Alaró – Palma ·
// 67,97 km · 552 m+" para cualquier sesión, con el mapa y el perfil de elevación dibujados
// a mano en SVG. En una sesión de natación en piscina eso es información falsa presentada
// como real.
//
// No existe en el repo ningún contrato, hook ni endpoint de rutas/GPX: el trayecto tendrá
// que salir del fichero FIT de la actividad, parseado en ingesta y servido como polilínea
// (ver `docs/BACKEND_GAPS.md`). Hasta entonces, estado vacío honesto.

import { SessionTabPlaceholder } from '@/components/sesiones/session-tab-placeholder';
import { Route } from 'lucide-react';

export function SessionTracksTab() {
  return (
    <SessionTabPlaceholder
      variant="embedded"
      title="Sin trayecto"
      description="El recorrido y el perfil de elevación salen del archivo de la actividad. Esta sesión todavía no tiene ninguno asociado."
      icon={<Route className="h-6 w-6" aria-hidden />}
      bullets={[
        'Se rellenará al sincronizar el reloj o subir el FIT/GPX.',
        'Incluirá mapa, desnivel real y segmentos.',
      ]}
    />
  );
}
