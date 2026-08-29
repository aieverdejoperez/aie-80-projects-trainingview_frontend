// Pieza del inicio, extraída de `home-view.tsx`.
//
// Ese fichero tenía 2.307 líneas y 36 componentes, cuando el límite del proyecto es 400. No
// era sólo deuda: era el punto donde chocaba todo el mundo. Medido el 29-08-2026 — de los 33
// ficheros que toqué en una jornada, 18 los tocaba también otra persona, y éste el que más
// (25 veces en 30 días por su parte, 6 por la mía en un día). Con una tarjeta por fichero,
// dos personas pueden trabajar en el inicio sin tocar la misma línea.
//
// La partición NO cambia comportamiento: el contenido de cada componente entra tal cual, con
// sus comentarios, y se verifica comparando la pantalla carácter a carácter antes y después.

'use client';
import { sportColor } from '@/shared/sports-catalog/sport-presentation';
import {
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog/use-sports-catalog';
import { Text } from '@/shared/ui';
import type { HomeViewProps } from '../home-view-props';
import { Card } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

export function TodayScheduleCard({ dashboard }: HomeViewProps) {
  const { data: sports } = useSportsQuery();
  const { data: disciplines } = useSportDisciplinesQuery();
  const sessions = dashboard?.todaySchedule;
  if (!sessions || sessions.length === 0) return null;

  const referenceDate = dashboard?.referenceDate ? new Date(dashboard.referenceDate) : new Date();
  const monthStr = referenceDate
    .toLocaleDateString('es-ES', { month: 'short' })
    .replace(/^\w/, (c) => c.toUpperCase());
  const dayStr = referenceDate.getDate().toString();
  const weekdayStr = referenceDate
    .toLocaleDateString('es-ES', { weekday: 'long' })
    .replace(/^\w/, (c) => c.toUpperCase());

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-col sm:flex-row sm:min-h-[120px]">
        {/* Lado izquierdo: Fecha */}
        <div className="flex w-full sm:w-[130px] shrink-0 flex-col justify-between bg-[color:var(--color-primary-soft)] p-5">
          <Text
            as="div"
            size="2xl"
            weight="bold"
            className="leading-tight text-[color:var(--color-text-strong)]"
          >
            {monthStr} {dayStr}
          </Text>
          <Text
            as="div"
            size="xs"
            className="mt-4 font-medium text-[color:var(--color-text-strong)] opacity-80"
          >
            {weekdayStr}
          </Text>
        </div>
        {/* Lado derecho: Sesiones */}
        <div className="flex flex-1 flex-col justify-center gap-3 p-5 bg-[color:var(--color-surface)]">
          {sessions.map((s, idx) => {
            const discipline = disciplines?.find((d) => d.id === s.sport || d.code === s.sport);
            const realSport = sports?.find(
              (sp) => sp.id === discipline?.sportId || sp.code === s.sport || sp.id === s.sport,
            );
            const bgColor = realSport ? sportColor(realSport) : s.color || 'var(--color-primary)';
            return (
              <div
                key={s.id || idx}
                className="relative flex flex-col justify-center overflow-hidden rounded-[var(--radius-lg)] px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.05)] ring-1 ring-[color:var(--color-card-border)]"
                style={{
                  backgroundColor: `color-mix(in oklch, ${bgColor} 14%, transparent)`,
                }}
              >
                <div
                  className="absolute bottom-0 left-0 top-0 w-1.5"
                  style={{ backgroundColor: bgColor }}
                />
                <Text as="div" size="sm" weight="semibold" tone="strong" className="truncate">
                  {s.title}
                </Text>
                <Text as="div" size="xs" className="mt-1 text-[color:var(--color-label)]">
                  {s.timeLabel}
                </Text>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

// ─── Sesión de hoy (898×248) ──────────────────────────────────────────────
