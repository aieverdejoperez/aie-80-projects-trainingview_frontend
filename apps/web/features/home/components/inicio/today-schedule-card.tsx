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
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { useDict } from '@/lib/i18n/provider';
import { sportColor } from '@/shared/sports-catalog/sport-presentation';
import {
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog/use-sports-catalog';
import { Text } from '@/shared/ui';
import type { HomeViewProps } from '../home-view-props';
import { Card, Micro } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

/**
 * LAS SESIONES DE HOY QUE LA TARJETA PRINCIPAL NO ENSEÑA.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ESTO ERA UNA BANDA QUE REPETÍA LO QUE YA ESTABA DOS VECES MÁS ARRIBA
 *
 * Ocupaba una fila entera del inicio con un bloque lima que decía «Ago 29 · Sábado» y, al
 * lado, las sesiones del día. Medido en pantalla el 29-08-2026: con una sola sesión, el DÍA
 * salía TRES veces —en el saludo, en este bloque y en el chip de la tarjeta— y la SESIÓN
 * dos, porque `todaySession` es exactamente `todayActivities[0]`, la misma que esta banda
 * pintaba la primera.
 *
 * Y no está en el nodo del inicio (`19681:28040`): su cuerpo es hero, siku, dispositivos,
 * indicadores, rejilla y banda inferior. Agenda del día no hay.
 *
 * Pero tampoco se borra, porque sí aporta algo que no está en ningún otro sitio: cuando hay
 * MÁS de una sesión, la tarjeta principal sólo enseña la primera y las demás no aparecerían
 * en el inicio. Así que se queda con eso y nada más:
 *
 *   · se pinta sólo si hay más de una sesión hoy,
 *   · enseña las que la tarjeta NO enseña —de la segunda en adelante—,
 *   · y el bloque de la fecha desaparece: el día ya está en el saludo, con su semana.
 */
export function TodayScheduleCard({ dashboard }: HomeViewProps) {
  const t = useDict(HOME_DICTIONARIES);
  const { data: sports } = useSportsQuery();
  const { data: disciplines } = useSportDisciplinesQuery();

  // La primera es la de la tarjeta «Sesión de hoy» (`todayActivities[0]` en el mapper), así
  // que aquí se salta. Con una sola sesión no queda nada que enseñar y no se pinta nada.
  const sessions = (dashboard?.todaySchedule ?? []).slice(1);
  if (sessions.length === 0) return null;

  return (
    <Card className="p-5">
      <Micro className="mb-3 block">{t.schedule_rest_title}</Micro>
      <div className="flex flex-col gap-3">
        <div className="flex flex-1 flex-col justify-center gap-3">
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
