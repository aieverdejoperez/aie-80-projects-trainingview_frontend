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

/**
 * `plan.intensity` llega como uno de cuatro valores del dominio (`low | moderate | high |
 * maximal`) y se estaba pintando CRUDO: en pantalla salia «moderate», en ingles.
 *
 * Devuelve `null` cuando el valor no esta en el juego cerrado. Es deliberado: un valor
 * desconocido tiene que ser un HUECO, nunca la palabra inglesa en la cara del usuario.
 */
const CLAVES_INTENSIDAD = {
  low: 'intensity_low',
  moderate: 'intensity_moderate',
  high: 'intensity_high',
  maximal: 'intensity_maximal',
} as const;

export function TodaySessionCard({ dashboard, onStartSession }: HomeViewProps) {
  const t = useDict(HOME_DICTIONARIES);
  const { data: sports } = useSportsQuery();
  const { data: disciplines } = useSportDisciplinesQuery();
  const s = dashboard?.todaySession;

  // Los tres estados del aside, decididos una vez y no repartidos por el JSX.
  const hayBarras = (s?.structure.length ?? 0) > 0;
  const clave =
    CLAVES_INTENSIDAD[(s?.structureSublabel ?? '').toLowerCase() as keyof typeof CLAVES_INTENSIDAD];
  // Un valor fuera del juego cerrado NO se pinta: mejor un hueco que «moderate» en ingles.
  const intensidad = clave ? t[clave] : null;
  const nivelIntensidad =
    { low: 1, moderate: 2, high: 3, maximal: 4 }[(s?.structureSublabel ?? '').toLowerCase()] ?? 0;
  const hayEstructura = hayBarras || intensidad !== null;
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
            {/*
                El color del deporte ya NO es la tinta. Medido sobre su propio tinte al 14 %:
                triatlon 2,14 · yoga 2,96 · ciclismo 3,23 · carrera 3,31 · natacion 4,64 —
                NINGUNO llega al 4,5 de AA a 10,5 px. Y el color viene del catalogo, o sea
                que es dato de usuario: no se le puede pedir que contraste.

                Ahora el color va en un punto de 6 px a saturacion plena —que es donde se
                lee como identidad— y la tinta es onyx, que da 14,0-15,1 con cualquier hex.

                `transparent` pasa a `var(--color-surface)` en el `color-mix`: con
                `transparent` la mezcla arrastra alfa y el tinte cambia segun lo que haya
                debajo.
              */}
            {displayName ? (
              <span
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-bold text-[color:var(--color-text-strong)]"
                style={{
                  background: `color-mix(in oklch, ${color} 14%, var(--color-surface))`,
                }}
              >
                <span
                  aria-hidden
                  className="size-1.5 shrink-0 rounded-full"
                  style={{ background: color }}
                />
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

        {/*
          Panel ESTRUCTURA — 242 de ancho en el Figma.

          TRES ESTADOS, y ninguno es una caja vacia. Antes el contenedor de barras se pintaba
          SIEMPRE, asi que cuando `plan.zones` venia vacio quedaban **74 px de aire reservados
          para un grafico que no existe** — que es lo que Laurent vio. Es el mismo patron que
          `season-card.tsx` ya arreglo para el rail de fases y que aqui no se aplico.

          A · hay reparto por zonas -> barras.
          B · no hay zonas pero si intensidad -> se pinta lo que SI se sabe, la intensidad.
          C · no hay ni una cosa ni la otra -> el aside NO se pinta y la columna izquierda
              se queda el ancho. Una caja vacia de 242 px es peor que no tenerla.
        */}
        {hayEstructura ? (
          <aside className="flex w-full shrink-0 flex-col gap-2 self-start rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] px-3.5 py-3 lg:w-[242px]">
            <Micro>{hayBarras ? t.structure_title : t.intensity_label}</Micro>
            {hayBarras ? (
              /* LAS BARRAS SE REPARTEN EL ANCHO, sean las que sean. El nodo dibuja ocho de
                 20 px, pero el DTO manda el reparto por ZONA, que son cinco como mucho. */
              <div className="flex h-[74px] items-end justify-between gap-1.5" aria-hidden="true">
                {s.structure.map((v, i) => {
                  const max = Math.max(...s.structure, 1);
                  return (
                    <span
                      key={String(i)}
                      className="min-w-[6px] max-w-[20px] flex-1 rounded-[var(--radius-sm)] bg-[color:var(--color-text-strong)]"
                      style={{ height: `${Math.max(10, (v / max) * 100)}%` }}
                    />
                  );
                })}
              </div>
            ) : (
              /* Medidor de intensidad: cuatro escalones, relleno hasta el alcanzado. No se
                 inventan barras de zona que no existen — se pinta otro dato, el que si hay. */
              <div className="flex h-[74px] items-end gap-1.5" aria-hidden="true">
                {[1, 2, 3, 4].map((n) => (
                  <span
                    key={n}
                    className={cn(
                      'flex-1 rounded-[var(--radius-sm)]',
                      n <= nivelIntensidad
                        ? 'bg-[color:var(--color-text-strong)]'
                        : 'bg-[color:var(--color-card-border)]',
                    )}
                    style={{ height: `${25 * n}%` }}
                  />
                ))}
              </div>
            )}
            {s.structureLabel && hayBarras && (
              <Text as="span" size="xs" weight="semibold" tone="strong">
                {s.structureLabel}
              </Text>
            )}
            {intensidad && (
              <span className="text-2xs leading-snug text-[color:var(--color-label)]">
                {intensidad}
              </span>
            )}
          </aside>
        ) : null}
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
