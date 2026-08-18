'use client';

// Pestaña "Gráfica" del editor de sesión.
//
// AQUÍ NO SE MONTA `SessionDetailGraficaTab`, y es a propósito. Ese componente se diseñó
// para una actividad EJECUTADA y, sin el DTO de detalle, cae a sus literales: enseñaba
// 67,97 km · 2:40:13 · 167 W de una salida de ciclismo en Mallorca para CUALQUIER sesión,
// fuese natación, fuerza o lo que fuera. Además sus curvas son `path` con coordenadas
// escritas a mano y las cifras del cursor salen de un `Math.sin()` sobre la posición del
// ratón: parecen telemetría y no lo son.
//
// La sesión del planificador es PRESCRIPCIÓN, no ejecución: no tiene series temporales que
// dibujar. Hasta que exista `GET activities/{id}/streams` (ver `docs/BACKEND_GAPS.md`), lo
// honesto es decir que no hay datos.

import { SessionTabPlaceholder } from '@/components/sesiones/session-tab-placeholder';
import { LineChart } from 'lucide-react';

export function SessionChartTab() {
  return (
    <SessionTabPlaceholder
      variant="embedded"
      title="Sin datos de telemetría"
      description="Las gráficas se dibujan con las series de la actividad ejecutada (velocidad, pulso, potencia, cadencia y altitud). Esta sesión todavía no tiene actividad registrada."
      icon={<LineChart className="h-6 w-6" aria-hidden />}
      bullets={[
        'Aparecerán al sincronizar el reloj o subir el archivo de la actividad.',
        'Podrás seleccionar un tramo y ver sus medias reales.',
      ]}
    />
  );
}
