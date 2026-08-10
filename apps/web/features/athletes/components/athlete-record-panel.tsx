'use client';

// athlete-record-panel.tsx — LA ficha desplegada de un atleta. Una sola.
//
// Existe porque había DOS. /athletes pintaba la semana en curso con sus sesiones, la
// temporada, el plan y las acciones; /athletes/groups, para el mismo atleta, pintaba un
// resumen distinto —siete barras grises de "volumen por día", carga 7 días y poco más—
// que ni se leía (seis de las siete barras iban en `--color-surface-muted`, casi
// invisibles) ni servía para hacer nada: no había forma de abrir una sesión ni de
// programar. Dos vistas del mismo atleta que no coincidían en nada.
//
// Ahora el panel es este componente y las dos pantallas lo montan. Lo que se arregle aquí
// se arregla en las dos, y no pueden volver a divergir.
//
// Se queda dentro de `features/athletes/` a propósito: lo usan dos pantallas de la MISMA
// feature, así que no hace falta subirlo a la capa de composición (regla B1).

import type { AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { cn } from '@/lib/utils/cn';
import { SessionCard, SessionDayColumn, Spinner } from '@/shared/ui';
import { CalendarPlus, ChevronRight, Flag, LineChart, MessageCircle, Receipt } from 'lucide-react';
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
  scheduleHref,
  reportHref,
  invoicesHref,
  onMessageAthlete,
  isMessageBusy,
  messageError,
  onClose,
  onChangeWeekCount,
}: {
  detail: AthleteDetail;
  weeks: AthleteWeek[];
  weekCount: WeekRange;
  isWeekLoading: boolean;
  now: Date;
  t: DetailDict;
  sessionHref: (sessionId: string) => string;
  assignPlanHref: (athleteId: string) => string;
  scheduleHref: (athleteId: string) => string;
  reportHref: (athleteId: string) => string;
  /** Facturación filtrada por el cliente de este atleta. Ver `lib/athlete-links.ts`. */
  invoicesHref: (clientId: string) => string;
  onMessageAthlete: ((athleteId: string) => void) | null;
  isMessageBusy: boolean;
  messageError: boolean;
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
          <WeekStrip
            weeks={weeks}
            isLoading={isWeekLoading}
            now={now}
            t={t}
            sessionHref={sessionHref}
          />
        </section>

        <div className="flex min-w-0 flex-col gap-4">
          <SeasonBlock detail={detail} planHref={assignPlanHref(detail.id)} t={t} />
          <PlanBlock detail={detail} t={t} />
        </div>
      </div>

      {/* LA FILA DE ACCIONES SÓLO LLEVA LO QUE NO ESTÁ YA A LA VISTA.
          Se cayó "Asignar plan": apuntaba EXACTAMENTE al mismo sitio que el enlace del
          bloque Temporada ("Ver plan" / "Crear temporada"), a treinta píxeles de aquí.
          Dos botones al mismo destino en el mismo panel no dan dos caminos, dan una duda.
          Y se añadió "Facturas", que era lo único de esta persona a lo que no se llegaba
          desde ningún sitio: la ficha enseña sus últimos cobros, pero sus FACTURAS
          —con número, base, IVA y retención— viven en Facturación. */}
      <div className="flex flex-wrap items-center gap-2 border-t border-[color:var(--color-border)] pt-3">
        <RecordLink
          Icon={CalendarPlus}
          label={t.action_schedule}
          eventId="athletes.detail.schedule"
          href={scheduleHref(detail.id)}
        />
        <RecordLink
          Icon={LineChart}
          label={t.action_report}
          eventId="athletes.detail.report"
          href={reportHref(detail.id)}
        />
        {/* Sin cliente de facturación no hay facturas que enseñar, así que no se pinta un
            enlace que llevaría a una lista vacía. Es un caso real: a alguien se le puede
            entrenar sin cobrarle. */}
        {detail.clientId && (
          <RecordLink
            Icon={Receipt}
            label={t.action_invoices}
            eventId="athletes.detail.invoices"
            href={invoicesHref(detail.clientId)}
          />
        )}
        <button
          type="button"
          data-event-id="athletes.detail.message"
          // Sin capa de mensajería montada el botón se deshabilita en vez de fingir:
          // un botón que se pulsa y no pasa nada es peor que uno apagado.
          disabled={!onMessageAthlete || isMessageBusy}
          onClick={() => onMessageAthlete?.(detail.id)}
          className={cn(
            'flex items-center gap-1.5 rounded-full px-3.5 py-2 text-2xs font-bold transition-colors',
            'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] hover:opacity-90',
            'disabled:cursor-not-allowed disabled:opacity-60',
          )}
        >
          {isMessageBusy ? (
            <Spinner size="sm" className="text-[color:var(--color-on-primary)]" />
          ) : (
            <MessageCircle size={13} strokeWidth={2} />
          )}
          {isMessageBusy ? t.message_opening : t.message}
        </button>

        {/* El fallo se dice AQUÍ, junto al botón que lo produjo, y no en un aviso
            global: la ficha puede estar a media pantalla de scroll. */}
        {messageError && (
          <span role="alert" className="text-2xs font-bold text-[color:var(--color-danger)]">
            {t.message_error}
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
 * Control de horizonte: una semana o dos. Dos botones y no un `select` porque son dos
 * opciones y el gesto tiene que costar un clic, no tres.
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
    <span
      className="flex items-center gap-0.5 rounded-full bg-[color:var(--color-surface-inset)] p-0.5"
      aria-label={t.week_range}
    >
      {([1, 2] as const).map((value) => (
        <button
          key={value}
          type="button"
          aria-pressed={count === value}
          data-event-id="athletes.detail.week_range"
          onClick={() => onChange(value)}
          className={cn(
            'rounded-full px-2.5 py-1 text-3xs font-bold transition-colors',
            count === value
              ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
              : 'text-[color:var(--color-label)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          {value === 1 ? t.week_range_one : t.week_range_two}
        </button>
      ))}
    </span>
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
  if (isLoading || weeks.length === 0) {
    return (
      <div className="flex h-[132px] items-center justify-center rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
        <Spinner size="sm" className="text-[color:var(--color-primary)]" />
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
      loadTss: acc.loadTss + w.totals.loadTss,
      plannedTss: acc.plannedTss + w.totals.plannedTss,
    }),
    { sessions: 0, minutes: 0, loadTss: 0, plannedTss: 0 },
  );
  const cumplido = totals.plannedTss
    ? Math.round((totals.loadTss / totals.plannedTss) * 100)
    : null;

  return (
    <div className="flex flex-col gap-2">
      {weeks.map((week, weekIndex) => (
        <div key={week.weekStartUtc} className="flex flex-col gap-1">
          {/* El rótulo de la semana solo aparece cuando hay más de una: con una sola sobra,
              porque la sección ya se llama "Semana en curso". */}
          {weeks.length > 1 && <ColLabel>{weekIndex === 0 ? t.week_this : t.week_next}</ColLabel>}
          <div className="grid grid-cols-7 gap-1.5">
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
                    day.loadTss > 0 ? (
                      <span className="font-mono text-3xs tabular-nums text-[color:var(--color-label)]">
                        {day.loadTss}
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
                        status: s.done ? 'completed' : 'planned',
                      }}
                    />
                  ))}
                </SessionDayColumn>
              );
            })}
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
          <strong className="text-[color:var(--color-text-strong)]">{totals.loadTss}</strong>{' '}
          {t.week_load}
          {cumplido !== null && ` · ${cumplido} % ${t.week_of_plan}`}
        </span>
      </div>
    </div>
  );
}

function SeasonBlock({
  detail,
  planHref,
  t,
}: {
  detail: AthleteDetail;
  /** Plan de temporada de ESTE atleta. El mismo destino que "Asignar plan". */
  planHref: string;
  t: DetailDict;
}) {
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
            href={planHref}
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
          href={planHref}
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
  detail: AthleteDetail;
  t: DetailDict;
}) {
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
  Icon: typeof CalendarPlus;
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
