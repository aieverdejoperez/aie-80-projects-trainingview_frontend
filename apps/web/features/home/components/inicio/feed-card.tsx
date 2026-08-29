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
import { useState } from 'react';
import type { HomeFeedPost } from '../home-view-props';
import { Avatar, Card, CardHeader, Micro } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Feed (898×224, filas compactas) ──────────────────────────────────────

export function FeedCard({ posts }: { posts: HomeFeedPost[] }) {
  const t = useDict(HOME_DICTIONARIES);
  const [tab, setTab] = useState(0);
  const TABS = [t.feed_following, t.feed_club, t.feed_popular];

  return (
    <Card className="p-5">
      <CardHeader
        title={t.feed_title}
        action={t.action_view_feed}
        href={ROUTES.app.feed()}
        eventId="home.widget.action"
      />
      <div className="mb-3 flex items-center gap-2">
        {TABS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setTab(i)}
            aria-pressed={i === tab}
            data-event-id="home.widget.action"
            className={cn(
              'rounded-full px-3 py-1.5 text-2xs font-bold transition-colors',
              i === tab
                ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="flex flex-col gap-2.5">
        {posts.map((post) => (
          <li
            key={post.id}
            className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] px-3.5 py-3"
          >
            <Avatar initials={post.initials} color={post.color} size={34} />
            {/* `basis-40`: la columna de métricas de la derecha es `shrink-0`, así que sin
                una base el nombre se estrujaba hasta desbordar. Con ella, cuando no caben
                juntos, es la FILA la que se parte —el `li` ya es `flex-wrap`— y las
                métricas bajan enteras debajo. */}
            <div className="flex min-w-0 flex-1 basis-40 flex-col">
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                <Text as="span" size="sm" weight="bold" tone="strong" truncate>
                  {post.author}
                </Text>
                <span className="truncate text-2xs text-[color:var(--color-label)]">
                  {post.meta}
                </span>
              </span>
              <Text as="span" size="xs" className="truncate text-[color:var(--color-text-muted)]">
                {post.title}
              </Text>
            </div>
            <div className="flex shrink-0 items-center gap-6">
              {post.metrics.map((m) => (
                <div key={m.label} className="flex flex-col items-end">
                  <Text as="span" size="sm" weight="bold" tone="strong" family="display">
                    {m.value}
                  </Text>
                  <Micro>{m.label}</Micro>
                </div>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-3 text-2xs text-[color:var(--color-label)]">
              <span className="flex items-center gap-1">
                <Icon name="heart" size={13} /> {post.likes}
              </span>
              <span className="flex items-center gap-1">
                <Icon name="message" size={13} /> {post.comments}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ─── Mis atletas (898×287) ────────────────────────────────────────────────
