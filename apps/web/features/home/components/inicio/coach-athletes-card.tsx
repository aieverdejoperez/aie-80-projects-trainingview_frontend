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

// figma-frame: /home
// home-view.tsx — visual PURO del dashboard de INICIO del entrenador.
// Figma 19681:28040 "INICIO · Entrenador (mix completo)".
//
// Medidas tomadas del frame, NO a ojo: contenido 1368 con padding 36 · KPIs 5×260
// con gap 16 · rejilla 898 + 24 + 446 · banda inferior 437 + 24 + 437 + 24 + 446 ·
// tarjetas con padding 18/20 y cabecera separada 16 del cuerpo.
//
// Reglas de color que respeta:
//   · La lima es marca y ACCIÓN (CTA principal, "hoy", progreso). Nunca dato suelto.
//   · Las variaciones al alza van en verde de éxito, no en lima.
//   · Las zonas usan su propia rampa `--color-zone-1…5` de theme.css.
//   · El color del deporte viene del catálogo y tiñe avatares y píldoras de deporte.
// NO importa api/ (guard B8): los tipos llegan por home-view-props (B10).

import { Icon } from '@/components/ui/icon';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Text } from '@/shared/ui';
import type { HomeCoachAthletes, HomeViewProps } from '../home-view-props';
import { AlertRow, Card, CardHeader, Micro, Pill } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Mis atletas (898×287) ────────────────────────────────────────────────

export function CoachAthletesCard({
  data,
  onAction,
}: {
  data: HomeCoachAthletes;
  onAction: HomeViewProps['onAthleteAction'];
}) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="p-5">
      <CardHeader
        title={t.athletes_title}
        badge={<Pill>{data.activeLabel}</Pill>}
        action={t.action_view_all}
        href={ROUTES.app.athletes()}
        eventId="home.widget.action"
      />

      {data.alerts.length > 0 && (
        <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-danger)]/35 bg-[color:var(--color-danger-soft)]/40 p-3.5">
          <div className="mb-2.5 flex items-center gap-2">
            <Icon name="alert-triangle" size={13} className="text-[color:var(--color-danger)]" />
            <Micro className="text-[color:var(--color-danger)]">{data.attentionLabel}</Micro>
            <Pill tone="danger">{data.alerts.length}</Pill>
            <span className="h-px flex-1 bg-[color:var(--color-danger)]/20" aria-hidden="true" />
          </div>
          <ul className="flex flex-col gap-2">
            {data.alerts.map((a) => (
              <AlertRow key={a.id} alert={a} onAction={onAction} />
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {data.stats.map((s, i) => (
          <div
            key={s.key}
            className={cn(
              'flex flex-col gap-1',
              i > 0 && 'sm:border-l sm:border-[color:var(--color-card-border)] sm:pl-4',
            )}
          >
            <Text
              as="span"
              size="xl"
              weight="bold"
              family="display"
              className={cn(
                'leading-none',
                s.alert
                  ? 'text-[color:var(--color-danger)]'
                  : 'text-[color:var(--color-text-strong)]',
              )}
            >
              {s.value}
            </Text>
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="text-2xs text-[color:var(--color-label)]">{s.label}</span>
              {s.tag && <Pill tone="lime">{s.tag}</Pill>}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}
