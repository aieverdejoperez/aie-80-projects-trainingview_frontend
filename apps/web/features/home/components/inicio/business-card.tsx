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
import type { HomeBusiness } from '../home-view-props';
import { Card, CardHeader, Micro, Pill } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Negocio (446×245) ────────────────────────────────────────────────────

export function BusinessCard({ business: b }: { business: HomeBusiness }) {
  const t = useDict(HOME_DICTIONARIES);
  const max = Math.max(...b.spark, 1);
  return (
    <Card>
      <CardHeader
        title={t.business_title}
        action={t.action_view_summary}
        href={ROUTES.app.business.dashboard()}
        eventId="home.widget.action"
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <Micro>{b.revenueLabel}</Micro>
          <span className="flex items-baseline gap-2">
            <Text
              as="span"
              size="2xl"
              weight="bold"
              tone="strong"
              family="display"
              className="leading-none"
            >
              {b.revenueValue}
            </Text>
            <Pill tone="lime">{b.revenueDelta}</Pill>
          </span>
        </div>
        <span className="flex h-10 shrink-0 items-end gap-1" aria-hidden="true">
          {b.spark.map((v, i) => (
            <span
              key={String(i)}
              className={cn(
                'w-2.5 rounded-[var(--radius-sm)]',
                i === b.spark.length - 1
                  ? 'bg-[color:var(--color-primary)]'
                  : 'bg-[color:var(--color-border)]',
              )}
              style={{ height: `${Math.max(12, (v / max) * 100)}%` }}
            />
          ))}
        </span>
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {b.rows.map((row) => (
          <li
            key={row.key}
            className="flex items-center gap-3 rounded-[var(--radius-icon)] border border-[color:var(--color-card-border)] px-3 py-2.5"
          >
            <Icon name="euro" size={14} className="shrink-0 text-[color:var(--color-label)]" />
            <Text
              as="span"
              size="xs"
              className="min-w-0 flex-1 truncate text-[color:var(--color-text)]"
            >
              {row.label}
            </Text>
            {row.badge && <Pill tone="danger">{row.badge}</Pill>}
            <Text as="span" size="sm" weight="bold" tone="strong" className="shrink-0">
              {row.value}
            </Text>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ─── Mensajes (446×448) ───────────────────────────────────────────────────
