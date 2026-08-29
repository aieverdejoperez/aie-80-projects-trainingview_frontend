'use client';

// athlete-record-panel.tsx — LA ficha desplegada de una persona. UNA SOLA, para todas.
//
// Existe porque había DOS, y la segunda era la mitad de la primera. /athletes pintaba la
// semana en curso con sus sesiones, la temporada, el plan y las acciones; /athletes/groups,
// para un miembro que no era atleta tuyo, pintaba otra cosa: siete barras grises de
// "volumen por día", "carga 7 días", "próxima sesión" y la frase "No entrena contigo".
// El entrenador abría a dos personas de la MISMA tabla con el mismo gesto y le contestaban
// dos pantallas distintas.
//
// LA REGLA AHORA: la ficha es esta y es la misma para todo el mundo. Lo que cambia de una
// persona a otra no es la FORMA, es el CONTENIDO — y cuando a un bloque le falta el dato,
// el bloque sigue estando y DICE con palabras qué le falta y por qué. Un estado vacío es un
// estado, no una excepción; esconder el bloque oculta el hueco en vez de señalarlo, y
// enseñar otro panel obliga a aprender dos pantallas para la misma pregunta.
//
// `detail === null` es exactamente ese caso: alguien de un grupo tuyo que NO entrena
// contigo. Su semana sí se pide (`subject: 'member'`, ver `athlete-week.contract.ts`);
// su temporada y su plan no existen porque no los llevas tú, y eso es lo que se dice.
//
// Se queda dentro de `features/athletes/` a propósito: lo usan dos pantallas de la MISMA
// feature, así que no hace falta subirlo a la capa de composición (regla B1).

import type { AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { cn } from '@/lib/utils/cn';
import { SessionCard, SessionDayColumn, Spinner, TabBar, tabPanelProps } from '@/shared/ui';
import { ChevronRight, Flag, LineChart, Receipt, Users } from 'lucide-react';
import Link from 'next/link';
import type { AthleteWeek } from '../api/contracts/athlete-week.contract';

/** Iniciales de los días, de lunes a domingo. */
const DIAS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

/** Micro-etiqueta de columna/sección. Misma en las dos pantallas que montan la ficha. */
function ColLabel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]',
        className,
      )}
    >
      {children}
    </span>
  );
}
import type { AthleteDetail } from '../api/contracts/athletes.contract';
import { formatEur } from '../lib/athlete-health';
import type { WeekRange } from './athletes-view-props';

type DetailDict = AthletesDict['detail'];

export function AthleteRecord({
  detail,
  weeks,
  weekCount,
  isWeekLoading,
  now,
  t,
  sessionHref,
  assignPlanHref,
  reportHref,
  invoicesHref,
  onClose,
  onChangeWeekCount,
}: {
  /**
   * `null` cuando la persona NO es atleta tuyo (un miembro de un grupo que sólo comparte
   * grupo contigo). No es un estado de carga: es la respuesta, y los bloques la dicen.
   */
  detail: AthleteDetail | null;
  weeks: AthleteWeek[];
  weekCount: WeekRange;
  isWeekLoading: boolean;
  now: Date;
  t: DetailDict;
  sessionHref: (sessionId: string) => string;
  assignPlanHref: (athleteId: string) => string;
  reportHref: (athleteId: string) => string;
  /** Facturación filtrada por el cliente de este atleta. Ver `lib/athlete-links.ts`. */
  invoicesHref: (clientId: string) => string;
  onClose: () => void;
  onChangeWeekCount: (count: WeekRange) => void;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <section className="flex min-w-0 flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ColLabel>{t.section_week}</ColLabel>
            <WeekRangeToggle count={weekCount} t={t} onChange={onChangeWeekCount} />
          </div>
          <div {...tabPanelProps('athlete-record', String(weekCount))}>
            <WeekStrip
              weeks={weeks}
              isLoading={isWeekLoading}
              now={now}
              t={t}
              sessionHref={sessionHref}
            />
          </div>
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          <SeasonBlock detail={detail} assignPlanHref={assignPlanHref} t={t} />
          <PlanBlock detail={detail} t={t} />
        </div>
      </div>

      {/* LA FILA DE ACCIONES SÓLO LLEVA LO QUE NO ESTÁ YA A LA VISTA.
          Se cayeron tres:
          · "Asignar plan" apuntaba EXACTAMENTE al mismo sitio que el enlace del bloque
            Temporada ("Ver plan" / "Crear temporada"), a treinta píxeles de aquí.
          · "Programar sesión" y "Mensaje" son los MISMOS dos botones, con los MISMOS dos
            iconos y el MISMO destino que las acciones de la fila —a las que se llega sin
            desplegar nada— sólo que con otro rótulo ("Escribir" arriba, "Mensaje" aquí).
            Dos botones al mismo sitio no dan dos caminos, dan una duda; y dos palabras
            para un solo gesto hacen creer que hacen cosas distintas.
          Se quedan las de la FILA porque están disponibles en las 24 filas sin abrir
          ninguna: un roster es una lista de trabajo, y si para trabajar hay que abrir, la
          lista sólo sirve para mirar. */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[color:var(--color-border)] pt-3">
        {detail ? (
          <>
            <RecordLink
              Icon={LineChart}
              label={t.action_report}
              eventId="athletes.detail.report"
              href={reportHref(detail.id)}
            />
            {/* Sin cliente de facturación no hay facturas que enseñar, así que no se pinta
                un enlace que llevaría a una lista vacía. Es un caso real: a alguien se le
                puede entrenar sin cobrarle. */}
            {detail.clientId && (
              <RecordLink
                Icon={Receipt}
                label={t.action_invoices}
                eventId="athletes.detail.invoices"
                href={invoicesHref(detail.clientId)}
              />
            )}
          </>
        ) : (
          /* Sin acciones porque no hay ninguna que se pueda cumplir: no se le programa, no
             se le informa y no se le factura a quien no entrena contigo. En vez de dejar la
             barra muda —o de pintar botones apagados que no explican nada— se dice de una
             vez qué relación tienes con esta persona. */
          <span className="flex items-center gap-1.5 text-2xs text-[color:var(--color-text-muted)]">
            <Users size={13} strokeWidth={2} className="shrink-0" />
            {t.external_footer}
          </span>
        )}

        <button
          type="button"
          data-event-id="athletes.detail.close"
          onClick={onClose}
          className="ml-auto text-2xs font-bold text-[color:var(--color-text-muted)] underline hover:text-[color:var(--color-text-strong)]"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
}

/**
 * Un bloque de la ficha que EXISTE pero no tiene dato, con el motivo escrito.
 *
 * Es la pieza que permite que la ficha sea una sola: sin ella, "esta persona no tiene
 * temporada tuya" sólo se podía contar escondiendo el bloque —y entonces la ficha de dos
 * personas distintas ya no se parece— o pintando un guion, que no dice nada.
 */
function BlockEmpty({ label, body }: { label: string; body: string }) {
  return (
    <section className="flex flex-col gap-2">
      <ColLabel>{label}</ColLabel>
      <div className="rounded-[12px] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
        <span className="text-2xs text-[color:var(--color-text-muted)]">{body}</span>
      </div>
    </section>
  );
}

/**
 * Control de horizonte: una semana o dos. Dos botones y no un `select` porque son dos
 * opciones y el gesto tiene que costar un clic, no tres.
 *
 * QUÉ FORMA TENÍA Y POR QUÉ GANA LA NUEVA. Era ya la cápsula correcta —fondo hundido,
 * activo en blanco elevado— pero copiada A MANO, con las medidas escritas aquí
 * (`px-2.5 py-1 text-3xs`) y no las del sistema; era, de hecho, la única de las nueve
 * barras que había acertado la forma, y aun así se veía distinta de las demás por medio
 * píxel. Lo que estaba mal de verdad es el ARIA: `aria-pressed` sobre botones crudos
 * dice «botón conmutado», y esto no conmuta un ajuste sino que CAMBIA el contenido de la
 * franja de abajo —una semana o dos—, que es la definición de pestaña. Con `aria-pressed`
 * un lector de pantalla nunca anuncia que la región de debajo acaba de cambiar, y aquí
 * cambia entera. Además no se navegaba con flechas.
 *
 * Las claves van en texto porque `TabBar` las usa para componer los `id` del par
 * pestaña↔panel; el `WeekRange` numérico se reconstruye al salir.
 */
function WeekRangeToggle({
  count,
  t,
  onChange,
}: {
  count: WeekRange;
  t: DetailDict;
  onChange: (count: WeekRange) => void;
}) {
  return (
    <TabBar
      id="athlete-record"
      ariaLabel={t.week_range}
      eventId="athletes.record.tab.select"
      value={String(count)}
      onChange={(key) => onChange(Number(key) as WeekRange)}
      tabs={[
        { key: '1', label: t.week_range_one },
        { key: '2', label: t.week_range_two },
      ]}
    />
  );
}

/**
 * La semana del atleta: LA MISMA rejilla que el calendario de programación.
 *
 * Antes esto eran cajitas propias —grises, con un filete negro a la izquierda y el deporte
 * reducido a una baldosa de 15 px—, y no se parecían en nada a lo que el mismo entrenador
 * acababa de programar dos pantallas más allá. Ahora la columna de día es
 * `SessionDayColumn` y cada sesión una `SessionCard` (`shared/ui`), las mismas primitivas
 * que pinta el calendario: color del deporte, pictograma, título y duración, y el
 * tratamiento «realizada» (tarjeta blanca con borde del deporte) para lo que ya está hecho.
 *
 * Pulsar una sesión no abre nada aquí: lleva al EDITOR de esa sesión, que es donde se
 * modifica de verdad. Duplicar la edición en la ficha sería un segundo sitio donde tocar lo
 * mismo, y acabarían discrepando.
 *
 * Descanso PLANIFICADO y día vacío se siguen pintando distinto: uno es una decisión del
 * entrenador y el otro un hueco por llenar.
 */
function WeekStrip({
  weeks,
  isLoading,
  now,
  t,
  sessionHref,
}: {
  weeks: AthleteWeek[];
  isLoading: boolean;
  now: Date;
  t: DetailDict;
  sessionHref: (sessionId: string) => string;
}) {
  if (isLoading) {
    return (
      <div className="flex h-[132px] items-center justify-center rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
        <Spinner size="sm" className="text-[color:var(--color-primary)]" />
      </div>
    );
  }

  // "No ha llegado" y "no hay nada" NO son lo mismo, y antes se pintaban igual: un spinner
  // eterno. Quien mira una ficha sin semana tiene que leer que no hay semana, no quedarse
  // esperando a que cargue algo que ya cargó.
  if (weeks.length === 0) {
    return (
      <div className="flex h-[132px] items-center justify-center rounded-[12px] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 text-center">
        <span className="text-2xs text-[color:var(--color-text-muted)]">{t.week_empty}</span>
      </div>
    );
  }

  const hoy = now.toISOString().slice(0, 10);

  // Los totales se suman sobre lo que se está VIENDO. Enseñar dos semanas y un pie que solo
  // cuenta la primera es una cifra que no cuadra con lo que hay encima.
  const totals = weeks.reduce(
    (acc, w) => ({
      sessions: acc.sessions + w.totals.sessions,
      minutes: acc.minutes + w.totals.minutes,
      totalLoad: acc.totalLoad + w.totals.totalLoad,
      plannedTss: acc.plannedTss + w.totals.plannedTss,
    }),
    { sessions: 0, minutes: 0, totalLoad: 0, plannedTss: 0 },
  );
  const cumplido = totals.plannedTss
    ? Math.round((totals.totalLoad / totals.plannedTss) * 100)
    : null;

  return (
    <div className="flex flex-col gap-2">
      {weeks.map((week, weekIndex) => (
        <div key={week.weekStartUtc} className="flex flex-col gap-1">
          {/* El rótulo de la semana solo aparece cuando hay más de una: con una sola sobra,
              porque la sección ya se llama "Semana en curso". */}
          {weeks.length > 1 && <ColLabel>{weekIndex === 0 ? t.week_this : t.week_next}</ColLabel>}
          {/*
            SIETE COLUMNAS SIEMPRE, PERO CON ANCHO MÍNIMO. Repartir el ancho disponible
            entre siete deja columnas de 48 px en un móvil, y ahí la tarjeta de sesión y la
            pastilla "Descanso" se salían de su caja hasta 19 px — texto cortado a mitad de
            palabra sin que nada avisara. Una semana tiene un tamaño natural: por debajo de
            él la tira se desplaza DENTRO de su propio contenedor y la página no crece.
          */}
          <div className="overflow-x-auto pb-1">
            <div className="grid min-w-[560px] grid-cols-7 gap-1.5 md:min-w-0">
              {week.days.map((day, i) => {
                const esHoy = day.dateUtc.slice(0, 10) === hoy;
                return (
                  <SessionDayColumn
                    key={day.dateUtc}
                    density="compact"
                    selected={esHoy}
                    header={
                      <ColLabel
                        className={esHoy ? 'text-[color:var(--color-text-strong)]' : undefined}
                      >
                        {DIAS[i]}
                      </ColLabel>
                    }
                    meta={
                      day.totalLoad > 0 ? (
                        <span className="font-mono text-3xs tabular-nums text-[color:var(--color-label)]">
                          {day.totalLoad}
                        </span>
                      ) : undefined
                    }
                  >
                    {day.rest && (
                      <span className="rounded-[6px] bg-[color:var(--color-surface-inset)] px-1.5 py-1 text-3xs font-bold text-[color:var(--color-label)]">
                        {t.week_rest}
                      </span>
                    )}

                    {day.sessions.map((s) => (
                      <SessionCard
                        key={s.id}
                        density="compact"
                        href={sessionHref(s.id)}
                        data-event-id="athletes.detail.open_session"
                        // El tooltip lleva el detalle que no cabe en una columna de un séptimo
                        // de la tira ("2000 m · Z1-Z2"): en la cajita solo entra la duración.
                        title={s.summary ? `${s.title} · ${s.summary}` : s.title}
                        session={{
                          id: s.id,
                          title: s.title,
                          subtitle: `${s.durationMin} ${t.minutes}`,
                          sport: s.sport,
                          // `done` es el mismo concepto que el `completed` del calendario, y
                          // por tanto tiene que verse igual: tarjeta blanca con borde del
                          // deporte, no un gris atenuado que parece deshabilitado.
                          status: s.done ? 'finished' : 'planned',
                        }}
                      />
                    ))}
                  </SessionDayColumn>
                );
              })}
            </div>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-2xs text-[color:var(--color-text-muted)]">
        <span>
          <strong className="text-[color:var(--color-text-strong)]">{totals.sessions}</strong>{' '}
          {t.week_sessions}
        </span>
        <span>
          <strong className="text-[color:var(--color-text-strong)]">{totals.minutes}</strong>{' '}
          {t.week_minutes}
        </span>
        <span>
          <strong className="text-[color:var(--color-text-strong)]">{totals.totalLoad}</strong>{' '}
          {t.week_load}
          {cumplido !== null && ` · ${cumplido} % ${t.week_of_plan}`}
        </span>
      </div>
    </div>
  );
}

function SeasonBlock({
  detail,
  assignPlanHref,
  t,
}: {
  detail: AthleteDetail | null;
  /** Plan de temporada de ESTE atleta. El mismo destino que "Asignar plan". */
  assignPlanHref: (athleteId: string) => string;
  t: DetailDict;
}) {
  // NO ENTRENA CONTIGO. La temporada es la periodización que pone el entrenador, así que
  // esta persona no tiene una "tuya" que enseñar — y tampoco se le puede crear, porque
  // crear una temporada a alguien que no es atleta tuyo no es una acción que exista. Se
  // dice, y punto: ofrecer "Crear temporada" aquí sería un botón que promete algo que el
  // sistema no puede cumplir.
  if (!detail) {
    return <BlockEmpty label={t.section_season} body={t.external_season} />;
  }

  if (!detail.season) {
    // Sin temporada la acción que toca es crearla, no esconder el bloque. Y crearla es
    // ir al plan de ese atleta: la pantalla de planificación ya resuelve el caso "no
    // hay ninguna" con su propio estado vacío + "Nueva temporada", así que duplicar
    // aquí un formulario de creación sería un segundo sitio donde nacen temporadas.
    return (
      <section className="flex flex-col gap-2">
        <ColLabel>{t.section_season}</ColLabel>
        <div className="flex flex-col items-start gap-2 rounded-[12px] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
          <span className="text-xs text-[color:var(--color-text-muted)]">{t.season_none}</span>
          <Link
            href={assignPlanHref(detail.id)}
            data-event-id="athletes.detail.create_season"
            className="rounded-full bg-[color:var(--color-primary)] px-3.5 py-2 text-2xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
          >
            {t.season_create}
          </Link>
        </div>
      </section>
    );
  }

  const season = detail.season;
  const avance = Math.min(100, Math.round((season.weekIndex / season.weekCount) * 100));

  return (
    <section className="flex flex-col gap-2">
      <ColLabel>{t.section_season}</ColLabel>
      <div className="flex flex-col gap-2.5 rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
            {season.name}
          </span>
          <span className="shrink-0 rounded-full bg-[color:var(--color-primary-soft)] px-2.5 py-0.5 text-2xs font-bold text-[color:var(--color-text-strong)]">
            {season.phase}
          </span>
        </div>

        <div className="flex items-center justify-between gap-2 text-2xs text-[color:var(--color-text-muted)]">
          <span>
            {t.season_week} {season.weekIndex} {t.season_of} {season.weekCount}
          </span>
          <span className="font-bold text-[color:var(--color-text-strong)]">{avance} %</span>
        </div>
        <span className="relative block h-1.5 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
          <span
            className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--color-primary)]"
            style={{ width: `${avance}%` }}
          />
        </span>

        {/* El objetivo solo se pinta si está declarado: nada de "—". */}
        {season.targetEventName && (
          <span className="flex items-center gap-2 text-2xs text-[color:var(--color-text-muted)]">
            <Flag size={12} strokeWidth={2} className="shrink-0" />
            {season.targetEventName}
            {season.targetEventDateUtc &&
              ` · ${new Date(season.targetEventDateUtc).toLocaleDateString('es-ES', {
                day: 'numeric',
                month: 'short',
              })}`}
          </span>
        )}

        <Link
          href={assignPlanHref(detail.id)}
          data-event-id="athletes.detail.open_season"
          className="flex items-center gap-1.5 pt-0.5 text-2xs font-bold text-[color:var(--color-text-strong)] hover:opacity-80"
        >
          {t.view_plan}
          <ChevronRight size={13} strokeWidth={2.4} />
        </Link>
      </div>
    </section>
  );
}

function PlanBlock({
  detail,
  t,
}: {
  detail: AthleteDetail | null;
  t: DetailDict;
}) {
  // NO ES CLIENTE TUYO: no hay plan contratado ni cobros, y por tanto no hay nada que
  // enseñar aquí. El bloque se queda para que la ficha sea la misma para todos, y dice
  // por qué está vacío en vez de mostrar `0 €`, que sería un hecho contable falso.
  if (!detail) {
    return <BlockEmpty label={t.section_plan} body={t.external_plan} />;
  }

  return (
    <section className="flex flex-col gap-2">
      <ColLabel>{t.section_plan}</ColLabel>
      <div className="flex flex-col gap-2 rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
              {detail.planName}
            </div>
            <div className="truncate text-2xs text-[color:var(--color-text-muted)]">
              {detail.planFocus}
            </div>
          </div>
          <div className="shrink-0 text-right">
            <div className="font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]">
              {formatEur(detail.revenueTotalCents)}
            </div>
            <div className="text-3xs text-[color:var(--color-label)]">{t.billed}</div>
          </div>
        </div>

        <ul className="flex flex-col gap-1 border-t border-[color:var(--color-border)] pt-2">
          {detail.payments.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-2 text-2xs">
              <span className="text-[color:var(--color-text-muted)]">
                {new Date(p.dateUtc).toLocaleDateString('es-ES', {
                  day: 'numeric',
                  month: 'short',
                })}
              </span>
              <span className="ml-auto font-bold text-[color:var(--color-text-strong)]">
                {formatEur(p.amountCents)}
              </span>
              <span
                className="rounded-md bg-[color:var(--color-surface-inset)] px-1.5 py-0.5 text-3xs font-bold"
                style={{
                  color: p.status === 'paid' ? 'var(--color-success)' : 'var(--color-warn)',
                }}
              >
                {p.status === 'paid' ? t.paid : t.payment_pending}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/**
 * Acción de la ficha que es un DESTINO. Se pinta como los demás botones de la fila
 * —el usuario no tiene por qué distinguir— pero es un `<Link>`: navega de verdad,
 * admite abrir en pestaña nueva y no necesita JavaScript para llevar a alguna parte.
 */
function RecordLink({
  Icon,
  label,
  eventId,
  href,
}: {
  Icon: typeof LineChart;
  label: string;
  eventId: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      data-event-id={eventId}
      className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-2 text-2xs font-bold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
    >
      <Icon size={13} strokeWidth={2} />
      {label}
    </Link>
  );
}
