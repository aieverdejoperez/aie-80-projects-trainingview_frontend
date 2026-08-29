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
import type { HomeCommunity } from '../home-view-props';
import { Bar } from './_graficos';
import { Card, CardHeader, Micro } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

export function CommunityCard({ community: c }: { community: HomeCommunity }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={t.community_title}
        action={t.action_view_all_short}
        href={ROUTES.app.socialTraining.challenges()}
        eventId="home.widget.action"
      />
      <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] p-3">
        <div className="flex items-center gap-2">
          <Icon name="zap" size={14} className="text-[color:var(--color-text-strong)]" />
          <Text as="span" size="sm" weight="bold" tone="strong" className="min-w-0 flex-1 truncate">
            {c.challengeTitle}
          </Text>
          <span className="shrink-0 rounded-full border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] px-2 py-0.5 text-3xs font-bold text-[color:var(--color-olive)]">
            {c.challengeStatus}
          </span>
        </div>
        <Bar pct={c.progressPct} className="mt-2.5 h-1.5" />
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <Text as="span" size="sm" weight="bold" tone="strong" family="display">
            {c.progressLabel}
          </Text>
          <span className="text-2xs text-[color:var(--color-label)]">{c.participantsLabel}</span>
        </div>
      </div>
      <div className="mt-auto flex flex-col gap-0.5 pt-3">
        <Micro>{c.clubLabel}</Micro>
        <Text as="span" size="xs" className="text-[color:var(--color-text)]">
          {c.clubValue}
        </Text>
      </div>
    </Card>
  );
}

// ─── Tira de dispositivos ─────────────────────────────────────────────────
