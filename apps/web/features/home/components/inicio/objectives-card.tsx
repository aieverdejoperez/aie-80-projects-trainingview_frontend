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
import { ROUTES } from '@/lib/routes/gen';
import { Text } from '@/shared/ui';
import type { HomeObjective } from '../home-view-props';
import { Bar } from './_graficos';
import { Card, CardHeader, Pill } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Banda inferior ───────────────────────────────────────────────────────

export function ObjectivesCard({
  objectives,
  globalPct,
}: {
  objectives: HomeObjective[];
  globalPct?: number;
}) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card>
      <CardHeader
        title={t.objectives_title}
        badge={
          typeof globalPct === 'number' ? <Pill tone="lime">{globalPct} % global</Pill> : undefined
        }
        action={t.action_edit}
        href={ROUTES.app.season.plan()}
        eventId="home.widget.action"
      />
      <ul className="flex flex-col gap-4">
        {objectives.map((o) => (
          <li key={o.id} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Text as="span" size="sm" weight="bold" tone="strong">
                {o.label}
              </Text>
              <Text as="span" size="sm" weight="bold" tone="strong" family="display">
                {o.pct} %
              </Text>
            </div>
            <Bar pct={o.pct} />
            <span className="text-2xs text-[color:var(--color-label)]">
              {o.detail ?? o.caption}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
