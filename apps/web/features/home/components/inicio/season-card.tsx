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
import type { HomeSeason } from '../home-view-props';
import { Card, CardHeader, Pill } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Temporada (446×203) ──────────────────────────────────────────────────

export function SeasonCard({ season }: { season: HomeSeason }) {
  const t = useDict(HOME_DICTIONARIES);
  const totalWeight = season.phases.reduce((acc, p) => acc + p.weight, 0) || 1;

  return (
    <Card>
      <CardHeader
        title={t.season_title}
        action={t.season_action}
        href={ROUTES.app.season.plan()}
        eventId="home.widget.action"
      />

      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-icon)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]">
          <Icon name="flag" size={17} />
        </span>
        <span className="flex min-w-0 flex-col">
          <Text as="span" size="base" weight="bold" tone="strong" family="display" truncate>
            {season.name}
          </Text>
          <span className="truncate text-2xs text-[color:var(--color-label)]">
            {season.dateLabel}
          </span>
        </span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        {/* LA PILDORA DE FASE SOLO SI HAY FASE. El endpoint del home no manda fases
				    del macrociclo; con la lista vacia salia una pildora lima SIN TEXTO —un
				    rectangulo de color pegado al borde— porque `phases[0]?.label` era
				    `undefined` y `Pill` pintaba igual. */}
        {season.phases[season.phaseIndex]?.label ? (
          <Pill tone="lime">{season.phases[season.phaseIndex]?.label}</Pill>
        ) : null}
        <span className="h-px flex-1 bg-[color:var(--color-card-border)]" aria-hidden="true" />
        <Text as="span" size="xs" weight="bold" tone="strong" className="shrink-0">
          {season.weekLabel}
        </Text>
      </div>

      {/* Raíl de fases: el ancho de cada segmento es su duración real.
			    Sin fases NO se pinta: un rail vacio es una franja gris de 26 px que ocupa
			    sitio y no dice nada. */}
      {season.phases.length > 0 ? (
        <div className="mt-3 flex h-[26px] gap-1">
          {season.phases.map((phase, i) => {
            const current = i === season.phaseIndex;
            return (
              <span
                key={`${phase.label}-${i}`}
                style={{ width: `${(phase.weight / totalWeight) * 100}%` }}
                className={cn(
                  '@container flex items-center justify-center overflow-hidden rounded-[var(--radius-sm)] text-2xs font-bold',
                  current
                    ? 'bg-[color:var(--color-primary)] text-[var(--color-on-primary)]'
                    : i < season.phaseIndex
                      ? 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]'
                      : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]',
                )}
                // El nombre completo siempre disponible, aunque el segmento vaya mudo.
                title={phase.label}
              >
                {/* EL RÓTULO SÓLO SI CABE — la misma regla que el raíl de zonas de «Tu
                    rendimiento», y por el mismo motivo: el nodo la aplica. `19681:28612`
                    dibuja cuatro segmentos y el cuarto, de 56 px, NO TIENE HIJO DE TEXTO;
                    los de 111, 135 y 96 sí lo llevan. La regla no es recortar, es callar
                    cuando no entra.

                    Aquí las fases duran lo que duran, así que un segmento puede quedarse en
                    nada —«Transición» sobre un 5 % de la temporada— y `truncate` a secas
                    dejaba «Tra…» dentro de una astilla. Con la consulta de contenedor eso se
                    resuelve a cualquier anchura, también en el móvil, donde la tarjeta mide
                    332 px y los cuatro segmentos se quedan a 55-90.

                    72 px es el umbral: por debajo el nodo calla (su mudo mide 56) y por
                    encima rotula (el más estrecho que rotula mide 96). Se conserva
                    `truncate` para los medianos: una etiqueta larga en un segmento justo se
                    corta con puntos suspensivos en vez de desbordar. */}
                <span className="hidden truncate px-1 @[72px]:inline-block">{phase.label}</span>
              </span>
            );
          })}
        </div>
      ) : null}

      <div className="mt-3 flex items-center gap-3">
        <span className="shrink-0 text-2xs text-[color:var(--color-label)]">
          {season.progressLabel}
        </span>
        <span className="h-px flex-1 bg-[color:var(--color-card-border)]" aria-hidden="true" />
        <span className="shrink-0 text-2xs font-bold text-[color:var(--color-text-strong)]">
          {season.weekCounter}
        </span>
      </div>
    </Card>
  );
}

// ─── Negocio (446×245) ────────────────────────────────────────────────────
