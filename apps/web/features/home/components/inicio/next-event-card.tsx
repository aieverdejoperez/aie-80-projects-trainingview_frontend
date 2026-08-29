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
import { Text } from '@/shared/ui';
import type { HomeNextEvent } from '../home-view-props';
import { Avatar, Card, CardHeader, Pill } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

export function NextEventCard({ event }: { event: HomeNextEvent }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={t.event_title}
        action={t.action_discover}
        href={ROUTES.app.socialTraining.challenges()}
        eventId="home.widget.action"
      />
      <div className="flex items-center gap-3.5">
        <span className="flex size-[52px] shrink-0 flex-col items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]">
          <span className="font-display text-lg font-bold leading-none">{event.day}</span>
          <span className="text-3xs font-bold tracking-[0.5px]">{event.month}</span>
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <Text as="span" size="base" weight="bold" tone="strong" family="display" truncate>
            {event.title}
          </Text>
          <span className="flex items-center gap-1 truncate text-2xs text-[color:var(--color-label)]">
            <Icon name="map-pin" size={11} />
            {event.location}
          </span>
        </span>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
        <span className="flex items-center">
          {event.attendees.map((a, i) => (
            <Avatar
              key={a.initials}
              initials={a.initials}
              color={a.color}
              size={28}
              className="border-2 border-[color:var(--color-surface)]"
            />
          ))}
        </span>
        <span className="min-w-0 flex-1 truncate text-2xs text-[color:var(--color-label)]">
          {event.attendeesLabel}
        </span>
        {event.statusLabel && <Pill tone="lime">{event.statusLabel}</Pill>}
      </div>
    </Card>
  );
}
