'use client';

import { selectTotals, useSessionEditorStore } from '@/lib/data/session-editor-store';
import { cn } from '@/lib/utils/cn';
import { Activity, Battery, Flame, Map as MapIcon, Timer, Zap } from 'lucide-react';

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

  const STATS = [
    {
      label: 'DISTANCIA',
      value: formatDistance(totals.distanceM),
      icon: <MapIcon className="w-4 h-4" />,
    },
    {
      label: 'TIEMPO',
      value: formatTime(totals.durationMin),
      icon: <Timer className="w-4 h-4" />,
    },
    {
      label: 'VEL. MEDIA',
      value: '25,5 km/h',
      icon: <Activity className="w-4 h-4" />,
    },
    { label: 'POTENCIA', value: '167 W', icon: <Zap className="w-4 h-4" /> },
    {
      label: 'FC MEDIA',
      value: '148 ppm',
      icon: <Flame className="w-4 h-4" />,
    },
    {
      label: 'TSS',
      value: totals.tss.toString(),
      icon: <Battery className="w-4 h-4" />,
    },
  ];

  return (
    <div className="flex flex-col flex-1 p-4 md:p-6 gap-8 overflow-y-auto min-h-0 bg-[color:var(--color-surface)]">
      {/* Stats Hero */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {STATS.map((stat, i) => (
          <div
            key={i}
            className="flex flex-col items-center justify-center gap-2 p-4 bg-muted/20 border border-[color:var(--color-border-soft)] rounded-[var(--radius-xl)] shadow-[var(--shadow-sm)]"
          >
            <div className="flex items-center gap-1.5 text-[color:var(--color-text-muted)] text-[10px] font-bold uppercase tracking-wider">
              {stat.icon}
              {stat.label}
            </div>
            <div className="text-xl font-bold tracking-tight text-[color:var(--color-text-strong)]">
              {stat.value.split(' ')[0]}
              {stat.value.includes(' ') && (
                <span className="text-sm font-medium text-[color:var(--color-text-muted)] ml-1">
                  {stat.value.split(' ')[1]}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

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
