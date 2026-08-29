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
import { sportGlyphForCode } from '@/shared/sports-catalog/sport-presentation';
import {
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog/use-sports-catalog';
import { Text } from '@/shared/ui';
import { SportGlyph, type SportGlyphName } from '@/shared/ui/primitives/sport-glyph';
import type { HomeWeek } from '../home-view-props';
import { ProgressRing } from './_graficos';
import { Card, Micro } from './_piezas';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Esta semana (446×419) ────────────────────────────────────────────────

/**
 * «Esta semana» — nodo 19681:28506.
 *
 * Vive en su propio fichero desde que `home-view.tsx` se partió: antes estaba dentro de un
 * módulo de 2.307 líneas y había que exportarla a mano sólo para poder probarla. Es la pieza
 * que más veces ha vuelto por estar mal, así que tenerla aislada importa.
 */
export function WeekCard({ week }: { week: HomeWeek }) {
  const t = useDict(HOME_DICTIONARIES);
  const { data: sports } = useSportsQuery();
  const { data: disciplines } = useSportDisciplinesQuery();
  const todayIndex = week.days.findIndex((d) => d.today);

  /**
   * GUID de disciplina → pictograma del deporte, encadenando por el CATÁLOGO:
   * disciplina.sportId → deporte.code → `sportGlyphForCode(code)`.
   *
   * El mapeo va SIEMPRE por `code`, nunca por GUID: el catálogo de beta se cargó por CSV
   * y los GUID no son predecibles. Si el catálogo aún no ha llegado, o la disciplina no
   * está en él, o el FE no reconoce ese deporte, se devuelve `undefined` y NO se pinta
   * icono — nunca el glifo de otro deporte (`sport-presentation.ts:105-112`).
   */
  const glyphForDiscipline = (disciplineId: string): SportGlyphName | undefined => {
    const discipline = disciplines?.find((di) => di.id === disciplineId);
    if (!discipline) return undefined;
    const sport = sports?.find((sp) => sp.id === discipline.sportId);
    return sport ? sportGlyphForCode(sport.code) : undefined;
  };

  /**
   * Altura de barra = minutos del día sobre el PICO de la semana.
   *
   * Aquí había `Math.max(10, (v / Math.max(...volume, 1)) * 100)` sobre unos "minutos"
   * ya topados a 100 en el mapper. Ese suelo de 10 y ese `1` de denominador fabricaban
   * siete barras al 10 % en una semana entera sin entrenar. Sin datos no se pinta nada:
   * una barra que no representa ningún minuto no debe existir.
   */
  const peakMinutes = Math.max(0, ...week.volumeMinutes);

  return (
    <Card>
      {/* SIN «Ver mes». El nodo 19681:28506 no lleva accion en esta cabecera: la tarjeta
			    entera es un enlace a la programacion a traves de la fila de la proxima sesion,
			    y un segundo enlace arriba que va al mismo sitio solo compite consigo mismo. */}
      <Text as="h2" size="base" weight="semibold" tone="strong" family="display" className="mb-3">
        {t.week_title}
      </Text>

      {/* LA TIRA OCUPA EL ANCHO DE LA TARJETA, como en el nodo 19681:28506.
			    Estaba topada a 420 px dentro de una tarjeta de 457: la semana quedaba encogida
			    a la izquierda con 37 px de aire muerto a la derecha. En el Figma los siete dias
			    se reparten el ancho entero, cada uno `flex-1`. */}
      <div data-component-id="CMP-HOME-TiraSemana" className="flex w-full items-start gap-1">
        {week.days.map((d) => {
          // Un día sin disciplinas es un día SIN sesión: ni icono, ni caja gris, ni
          // número resaltado. Antes la condición era `d.sportIcon`, que el mapper
          // rellenaba siempre, así que "tiene sesión" era verdad los siete días.
          const hasSession = d.sportDisciplineIds.length > 0;
          const iconName = d.sportDisciplineIds
            .map(glyphForDiscipline)
            .find((name): name is SportGlyphName => name !== undefined);
          return (
            <div
              key={d.num}
              className={cn(
                // ALTURA FIJA. El nodo 19681:28509 da 88 px a las siete celdas, con el
                // icono a 8, la letra a 32 y el numero a 52 — posiciones, no apilado
                // elastico. Sin altura fija la tira medía 77 y las cajas quedaban
                // apretadas contra el numero.
                'flex h-[88px] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[var(--radius-lg)]',
                // LA CAJA DICE «AQUI HAY ALGO», no «esto ya esta hecho». Estaba
                // condicionada a `d.done`, asi que un dia planificado y un dia vacio se
                // pintaban igual — y distinguir eso es justo para lo que se mira la tira.
                // Que ya este hecho lo dice el icono, en negro en vez de gris.
                //
                // Y HOY NO LA LLEVA. En el Figma la celda del dia actual tiene el fondo de
                // la tarjeta —medido sobre el render: #FFFFFF, frente al #F6F6F7 de las
                // demas— porque el dia ya va marcado con el circulo lima. Con caja Y
                // circulo hay dos enfasis peleandose en la misma celda, que es la mancha
                // que se veia en pantalla.
                hasSession && !d.today && 'bg-[color:var(--color-surface-muted)]',
              )}
            >
              <span className="flex h-[18px] items-center" aria-hidden="true">
                {iconName ? (
                  // EL ICONO DICE SI YA LO HICISTE. En el Figma (19681:28509) el sabado
                  // lleva el corredor en GRIS y el lunes la mancuerna en negro: la sesion
                  // planificada y la ya hecha no se pintan igual. Con los dos al mismo
                  // tono, la tira no distingue lo hecho de lo pendiente — que es
                  // literalmente para lo que se mira.
                  <SportGlyph
                    name={iconName}
                    size={18}
                    className={
                      d.done
                        ? 'text-[color:var(--color-text-strong)]'
                        : 'text-[color:var(--color-label)]'
                    }
                  />
                ) : null}
              </span>
              <Micro>{d.label}</Micro>
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-full font-display text-sm font-bold',
                  d.today
                    ? 'bg-[color:var(--color-primary)] font-extrabold text-[var(--color-on-primary)]'
                    : hasSession
                      ? 'text-[color:var(--color-text-strong)]'
                      : 'text-[color:var(--color-label)]',
                )}
              >
                {d.num}
              </span>
            </div>
          );
        })}
      </div>

      {/* LA FILA DE LA PROXIMA SESION SOLO SE PINTA SI HAY UNA.
			    Antes se pintaba siempre, con «Próxima / Sesión» escrito a mano en el mapper:
			    una fila pulsable que llevaba al calendario tuvieras algo hoy o no. */}
      {week.nextTitle ? (
        <Link
          href={ROUTES.app.season.programming()}
          data-event-id="home.widget.action"
          className="mt-4 flex items-center gap-3 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] p-3 transition-colors hover:bg-[color:var(--color-border-soft)]"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]">
            {/* EL PICTOGRAMA ES EL DEL DEPORTE DE ESA SESION, no una natacion fija.
					    Iba `<Icon name="swim">` clavado, asi que una tirada a pie salia con
					    el nadador. Si la disciplina no esta en el catalogo no se pinta glifo
					    de otro deporte: se pinta el generico de sesion. */}
            {(() => {
              const glifo = week.nextDisciplineId
                ? glyphForDiscipline(week.nextDisciplineId)
                : undefined;
              return glifo ? (
                <SportGlyph name={glifo} size={20} />
              ) : (
                <Icon name="session" size={20} />
              );
            })()}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <Micro>{week.nextLabel}</Micro>
            <Text as="span" size="sm" weight="bold" tone="strong" family="display" truncate>
              {week.nextTitle}
            </Text>
          </span>
          <Icon name="chevron" size={15} className="text-[color:var(--color-label)]" />
        </Link>
      ) : null}

      <Micro className="mt-4 block">{t.week_volume_label}</Micro>
      <div className="mt-2 grid h-[58px] grid-cols-7 items-end gap-1.5" aria-hidden="true">
        {week.volumeMinutes.map((v, i) => (
          <span key={String(i)} className="flex h-full items-end justify-center">
            {peakMinutes > 0 ? (
              <span
                className={cn(
                  'w-[18px] rounded-[var(--radius-sm)]',
                  i === todayIndex && v > 0
                    ? 'bg-[color:var(--color-primary)]'
                    : 'bg-[color:var(--color-border)]',
                )}
                // UN DIA DE CERO MINUTOS DEJA SU MARCA, no un hueco.
                //
                // Antes no se pintaba nada, y el grafico perdia el eje: con cuatro dias
                // vacios quedaban cuatro huecos y las barras flotando sin referencia de
                // donde empiezan. El Figma (19681:28559) le da 6 px de 60 a los dos dias
                // sin volumen — es la linea base del grafico, no un minuto inventado.
                //
                // El 6/60 del Figma se respeta como MINIMO en pixeles, no como
                // porcentaje: en porcentaje, un dia de 1 minuto en una semana de 200 se
                // pintaria igual que uno de cero.
                style={{ height: v > 0 ? `max(6px, ${(v / peakMinutes) * 100}%)` : '6px' }}
              />
            ) : null}
          </span>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 pt-1">
        {[
          { v: week.sessions, l: t.week_sessions },
          { v: week.time, l: t.week_time },
          { v: week.distance, l: t.week_distance },
        ].map((s, i) => (
          <div
            key={s.l}
            className={cn(
              'flex flex-col gap-0.5',
              i > 0 && 'border-l border-[color:var(--color-card-border)] pl-4',
            )}
          >
            <Text as="span" size="lg" weight="bold" tone="strong" family="display">
              {s.v}
            </Text>
            <span className="text-2xs text-[color:var(--color-label)]">{s.l}</span>
          </div>
        ))}
      </div>

      {/* `planPct === null` = no había NADA planificado esa semana. No es un 0 %: pintar
          el anillo vacío y «0 % del plan» acusa de incumplir un plan que no existía. */}
      {week.planPct !== null && (
        // SIN `border-t`. El nodo 19681:28584 no dibuja separador aqui: el anillo
        // cierra la tarjeta y una raya mas la parte en dos mitades que no significan
        // nada. Los separadores de esta tarjeta son los VERTICALES entre las tres
        // cifras, y esos si estan.
        <div className="mt-4 flex items-center justify-center gap-2 pt-1">
          <ProgressRing pct={week.planPct} />
          <Text as="span" size="sm" weight="bold" tone="strong">
            {week.planPct}% {t.week_plan_suffix}
          </Text>
        </div>
      )}
    </Card>
  );
}

// ─── Temporada (446×203) ──────────────────────────────────────────────────
