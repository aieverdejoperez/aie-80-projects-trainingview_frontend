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
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { sportColor } from '@/shared/sports-catalog/sport-presentation';
import {
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog/use-sports-catalog';
import { Text } from '@/shared/ui';
import type { HomeViewProps } from '../home-view-props';
import { CTA_GHOST, CTA_PRIMARY, Card, CardHeader, Micro } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Sesión de hoy (898×248) ──────────────────────────────────────────────

export function TodaySessionCard({ dashboard, onStartSession }: HomeViewProps) {
  const t = useDict(HOME_DICTIONARIES);
  const { data: sports } = useSportsQuery();
  const { data: disciplines } = useSportDisciplinesQuery();
  const s = dashboard?.todaySession;
  if (!s) return null;

  const discipline = disciplines?.find((d) => d.id === s.sport || d.code === s.sport);
  const realSport = sports?.find(
    (sp) => sp.id === discipline?.sportId || sp.code === s.sport || sp.id === s.sport,
  );
  const color = realSport ? sportColor(realSport) : s.sportColor;
  // SIN NOMBRE NO HAY CHIP.
  //
  // Aquí caía a `s.sport` —el GUID crudo— cuando la disciplina no estaba en el catálogo:
  // un identificador de 36 caracteres pintado como si fuera el nombre de un deporte. Y con
  // `sport: null` sería un chip vacío de color. Se pinta cuando hay algo que decir.
  const displayName = discipline?.name ?? realSport?.name ?? null;

  return (
    <Card className="p-5">
      <CardHeader
        title={t.today_title}
        action={t.action_view_plan}
        href={ROUTES.app.season.programming()}
        eventId="home.widget.action"
      />
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3">
            {displayName ? (
              <span
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-bold"
                style={{
                  background: `color-mix(in oklch, ${color} 14%, transparent)`,
                  color: color,
                }}
              >
                {displayName}
              </span>
            ) : null}
            <Micro>{s.timeLabel}</Micro>
          </div>

          <Text
            as="h3"
            size="xl"
            weight="bold"
            tone="strong"
            family="display"
            className="mt-2.5 tracking-[-0.2px]"
          >
            {s.title}
          </Text>
          <Text as="p" size="xs" className="mt-1 text-[color:var(--color-label)]">
            {s.planLabel}
          </Text>

          {/* Rejilla, no `flex-wrap`.
              Con flex el separador se ponía a «todos menos el primero», así que al saltar
              de línea el primero de la segunda fila heredaba filete y sangría y quedaba
              descolgado —es lo que le pasaba a «Z1–Z3» a 390 px—. En una rejilla las
              columnas son fijas y el filete se cancela por posición: `4n+1` en ancho y
              `2n+1` en estrecho son SIEMPRE el primero de su fila. */}
          <div
            className={cn(
              // `w-fit`: las columnas miden lo que mide su contenido y la fila se queda a
              // la izquierda. Sin él la rejilla reparte TODO el ancho y a 820 px cuatro
              // cifras cortas quedaban separadas por 150 px de nada, que es la misma
              // enfermedad que estiraba los días de la semana.
              'mt-4 grid w-fit grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 sm:gap-x-8',
              '[&>*:nth-child(2n+1)]:border-l-0 [&>*:nth-child(2n+1)]:pl-0',
              'sm:[&>*:nth-child(2n+1)]:border-l sm:[&>*:nth-child(2n+1)]:pl-8',
              'sm:[&>*:nth-child(4n+1)]:border-l-0 sm:[&>*:nth-child(4n+1)]:pl-0',
            )}
          >
            {s.metrics.map((m, i) => (
              <div
                key={m.label}
                className={cn(
                  'flex min-w-0 flex-col gap-0.5',
                  i > 0 && 'border-l border-[color:var(--color-card-border)] pl-8',
                )}
              >
                <Text as="span" size="lg" weight="bold" tone="strong" family="display">
                  {m.value}
                </Text>
                <span className="text-2xs text-[color:var(--color-label)]">{m.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartSession}
              data-event-id="home.session.start"
              className={CTA_PRIMARY}
            >
              <Icon name="play" size={13} />
              {t.action_start}
            </button>
            <Link
              href={ROUTES.app.season.sessions()}
              data-event-id="home.session.details"
              className={CTA_GHOST}
            >
              {t.action_details}
            </Link>
          </div>
        </div>

        {/* Panel ESTRUCTURA — 242 de ancho en el Figma */}
        <aside className="flex w-full shrink-0 flex-col gap-2 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] p-4 lg:w-[242px]">
          <Micro>{t.structure_title}</Micro>
          {/* LAS BARRAS SE REPARTEN EL ANCHO, sean las que sean.
              El nodo 19681:28240 dibuja OCHO barras de 20 px llenando 212, pero el DTO no
              manda ocho repeticiones: manda el reparto por ZONA, que son cinco como mucho.
              Con `justify-center` y 11 px fijos, cinco barras ocupaban 79 px de 212 y la
              caja quedaba con un tercio de dibujo y dos tercios de aire.
              `flex-1` con techo de 20 px —el ancho del Figma— y `justify-between` reparte:
              el gráfico llena la caja con cinco zonas igual que lo haría con ocho. */}
          <div className="flex h-[74px] items-end justify-between gap-1.5" aria-hidden="true">
            {s.structure.map((v, i) => {
              const max = Math.max(...s.structure, 1);
              const peak = v >= max;
              return (
                <span
                  key={String(i)}
                  className={cn(
                    'min-w-[6px] max-w-[20px] flex-1 rounded-[var(--radius-sm)]',
                    peak
                      ? 'bg-[color:var(--color-primary)]'
                      : 'bg-[color:var(--color-text-strong)]',
                  )}
                  style={{ height: `${Math.max(10, (v / max) * 100)}%` }}
                />
              );
            })}
          </div>
          <Text as="span" size="xs" weight="semibold" tone="strong">
            {s.structureLabel}
          </Text>
          {s.structureSublabel && (
            <span className="text-2xs leading-snug text-[color:var(--color-label)]">
              {s.structureSublabel}
            </span>
          )}
        </aside>
      </div>
    </Card>
  );
}

// ─── Carga de entrenamiento (898×280) ─────────────────────────────────────

/**
 * «Neuromuscular · −11,2» — el rótulo de la curva con su último punto.
 *
 * Sin serie no se añade nada: una curva vacía con un «0» detrás diría que la medición
 * existe y vale cero, que es lo contrario de que no haya medición.
 */
