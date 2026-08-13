'use client';

import { selectTotals, useSessionEditorStore } from '@/lib/data/session-editor-store';
import { cn } from '@/lib/utils/cn';
import { KpiStrip } from '@/shared/ui';

/** Parte «1,20 km» en cifra y unidad. Si no hay espacio, no hay unidad: no se inventa. */
function splitUnit(text: string): { value: string; unit?: string } {
  const space = text.indexOf(' ');
  if (space < 0) return { value: text };
  return { value: text.slice(0, space), unit: text.slice(space + 1) };
}

export function SessionSummaryTab() {
  const draft = useSessionEditorStore((s) => s.draft);
  const totals = selectTotals(draft);

  // Formatters simples
  const formatTime = (min: number) => {
    const h = Math.floor(min / 60);
    const m = Math.floor(min % 60);
    const s = Math.round((min % 1) * 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const formatDistance = (m: number) => {
    if (m >= 1000) return `${(m / 1000).toFixed(2)} km`;
    return `${m} m`;
  };

  /**
   * Cifra y unidad SEPARADAS en el dato, no partidas al pintar. Antes se guardaban juntas
   * («25,5 km/h») y la celda hacía `value.split(' ')` para sacar la unidad: cualquier valor
   * con dos espacios —o sin ninguno— salía a medias y nadie se enteraba.
   */
  const STATS = [
    {
      key: 'distance',
      label: 'Distancia',
      ...splitUnit(formatDistance(totals.distanceM)),
    },
    { key: 'time', label: 'Tiempo', value: formatTime(totals.durationMin) },
    { key: 'speed', label: 'Vel. media', value: '25,5', unit: 'km/h' },
    { key: 'power', label: 'Potencia', value: '167', unit: 'W' },
    { key: 'hr', label: 'FC media', value: '148', unit: 'ppm' },
    { key: 'tss', label: 'TSS', value: totals.tss.toString() },
  ];

  return (
    <div className="flex flex-col flex-1 p-4 md:p-6 gap-8 overflow-y-auto min-h-0 bg-[color:var(--color-surface)]">
      {/* Las seis cifras de la sesión. ERAN seis cajas con borde, fondo y sombra PROPIOS en
          una rejilla `2 / 3 / 6`: seis objetos del peso de una tarjeta accionable para enseñar
          seis números, y en el escalón intermedio (`md`) la última fila quedaba con tres
          celdas y un hueco. Seis tampoco lo reparte bien ningún número de columnas cuando el
          panel del editor se estrecha al abrir el chat. Con la banda es UNA caja con filetes
          de 1 px que reparte cuando caben las seis y desliza cuando no. Los iconos se caen:
          el rótulo ya nombra la métrica y a 24 px robaban el sitio del número. */}
      <KpiStrip ariaLabel="Resumen de la sesión" items={STATS} />

      {/* Breakdown de Zonas de entrenamiento y Elevación */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-[color:var(--color-text-strong)]">
            Perfil de Elevación & Zonas
          </h3>
          <div className="h-64 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] flex items-center justify-center overflow-hidden relative shadow-[var(--shadow-sm)]">
            <span className="text-[color:var(--color-text-muted)] text-sm font-medium">
              Gráfica en construcción
            </span>
            {/* Simulación del perfil con barras abajo (según figma) */}
            <div className="absolute bottom-0 inset-x-0 h-4 flex w-full">
              <div className="bg-blue-400 h-full w-1/4" />
              <div className="bg-green-400 h-full w-2/4" />
              <div className="bg-orange-400 h-full w-1/4" />
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-4">
          <h3 className="text-sm font-semibold text-[color:var(--color-text-strong)]">
            Tiempo en Zonas
          </h3>
          <div className="flex flex-col gap-3 p-4 border border-[color:var(--color-border-soft)] rounded-[var(--radius-xl)] shadow-[var(--shadow-sm)]">
            {[
              {
                zone: 'Z1',
                name: 'Recuperación',
                percent: 15,
                color: 'bg-gray-400',
              },
              {
                zone: 'Z2',
                name: 'Resistencia',
                percent: 60,
                color: 'bg-blue-400',
              },
              { zone: 'Z3', name: 'Tempo', percent: 15, color: 'bg-green-400' },
              {
                zone: 'Z4',
                name: 'Umbral',
                percent: 10,
                color: 'bg-orange-400',
              },
              { zone: 'Z5', name: 'Vo2 Max', percent: 0, color: 'bg-red-500' },
            ].map((z) => (
              <div key={z.zone} className="flex items-center gap-3">
                <div
                  className={cn(
                    'w-8 h-5 rounded-md flex items-center justify-center text-[10px] font-bold text-white',
                    z.color,
                  )}
                >
                  {z.zone}
                </div>
                <div className="flex-1">
                  <div className="h-2 w-full bg-[color:var(--color-surface-muted)] rounded-full overflow-hidden">
                    <div className={cn('h-full', z.color)} style={{ width: `${z.percent}%` }} />
                  </div>
                </div>
                <div className="text-xs font-semibold w-8 text-right text-[color:var(--color-text-muted)]">
                  {z.percent}%
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
