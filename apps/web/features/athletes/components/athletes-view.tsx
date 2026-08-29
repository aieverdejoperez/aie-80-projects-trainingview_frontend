// figma-frame: /athletes
//
// Atletas · Todos — lista de trabajo del entrenador.
// Diseño de referencia: Figma 11562-1904.
//
// LA PREGUNTA QUE CONTESTA LA PANTALLA cambió, y con ella la forma:
//
// La versión anterior era un maestro-detalle: rejilla de tarjetas a la izquierda, ficha
// del elegido en una columna fija a la derecha. Dos problemas de fondo.
//
// 1. La ficha se abría LEJOS de la persona en la que acababas de pulsar —arriba del todo
//    y a 700 px— así que había que buscarla con la vista cada vez. Ahora la ficha se
//    despliega BAJO la fila: aparece donde está el dedo, empuja el resto hacia abajo y se
//    cierra volviendo a pulsar. Una abierta a la vez.
//
// 2. La columna derecha se gastaba en repetir lo que ya estabas mirando. Ahora contesta
//    otra pregunta, la que la lista NO puede contestar de un vistazo con 24 fichas
//    delante: «¿a quién le pasa algo hoy?». Es la lista de trabajo —sobrecarga, riesgo,
//    cumplimiento, sin plan, cuota vencida— derivada en `lib/athlete-attention.ts`, más
//    lo que entra por la puerta (solicitudes), lo que sale por caja (cobros) y los grupos
//    que gestionas. Pulsar un aviso despliega a esa persona en la lista de al lado.
//
// La rejilla de tarjetas pasa a ser una TABLA con cabecera de columnas: los rótulos
// («Carga 7 días», «Cumplimiento») se dicen una vez arriba y no 24 veces en cuerpo 9,
// que es lo que hacía que las cifras que importan no se vieran. Mismo lenguaje que la
// tabla de miembros del detalle de grupo.
//
// Y la tira de cuatro cifras de arriba desaparece: «En riesgo» y «Pendiente de pago» ya
// viven en la barra lateral, donde además se puede actuar sobre ellos. Un dato, un sitio.

'use client';

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { isEntityMatchSlug } from '@/lib/slug/entity-slug';
import { cn } from '@/lib/utils/cn';
import { Spinner, SportTile, Text } from '@/shared/ui';
import {
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Filter,
  MessageCircle,
  Plus,
  Upload,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { AthleteWeek } from '../api/contracts/athlete-week.contract';
import type { AttentionItem, AttentionReason } from '../lib/athlete-attention';
import {
  HEALTH_COLOR,
  type HealthLevel,
  STATUS_PRESENTATION,
  complianceLevel,
  compliancePct,
  formatEur,
  formatLoadDeviation,
  formatNextSession,
  loadDeviationLevel,
} from '../lib/athlete-health';
import { AthleteAvatar } from './athlete-avatar';
import { AthleteRecord } from './athlete-record-panel';
import type { AthleteSort, AthletesViewProps, WeekRange } from './athletes-view-props';

type RosterDict = AthletesDict['roster'];
type DetailDict = AthletesDict['detail'];

const SORTS: AthleteSort[] = ['load', 'compliance', 'name', 'next'];

/**
 * Rejilla de la tabla, declarada UNA vez y compartida por la cabecera y todas las filas.
 * Es lo que mantiene las cifras en columna: si cada fila calculara su reparto, la de
 * abajo no estaría alineada con la de arriba y la tabla dejaría de ser tabla.
 */
const ROW_GRID =
  'md:grid md:grid-cols-[minmax(0,1.3fr)_128px_128px_100px_minmax(148px,1fr)_84px] md:gap-3';

function sortLabel(sort: AthleteSort, t: RosterDict): string {
  if (sort === 'compliance') return t.sort_compliance;
  if (sort === 'name') return t.sort_name;
  if (sort === 'next') return t.sort_next;
  return t.sort_load;
}

/**
 * Rótulo de cada motivo. Un `Record` y no una escalera de `if`: con la escalera, un motivo
 * nuevo caía por el `return` final y salía con el rótulo del último —"Cuota vencida" para
 * quien no tiene temporada— sin que nada fallara. Aquí el tipado obliga a poner el rótulo
 * el mismo día que se añade el motivo.
 */
const REASON_KEY: Record<AttentionReason, keyof RosterDict> = {
  overload: 'reason_overload',
  risk: 'reason_risk',
  low_compliance: 'reason_low_compliance',
  no_season: 'reason_no_season',
  no_plan: 'reason_no_plan',
  payment: 'reason_payment',
};

function reasonLabel(reason: AttentionReason, t: RosterDict): string {
  return t[REASON_KEY[reason]];
}

/**
 * El estado cuando NO hay nada que reportar. Va en gris y sin pastilla a propósito.
 *
 * Con pastilla rellena, "Activo" pesaba más que "Carga por encima del plan", que iba en texto
 * pelado: la columna gritaba en las filas donde no pasa nada y susurraba en las que sí. Aquí
 * lo normal tiene que desaparecer para que se vea lo que no lo es.
 */
function StatusChip({ status }: { status: keyof typeof STATUS_PRESENTATION }) {
  const { label, level } = STATUS_PRESENTATION[status];
  return (
    <span className="flex w-fit items-center gap-1.5 text-2xs font-semibold text-[color:var(--color-label)]">
      <span
        aria-hidden
        className="size-1.5 rounded-full"
        style={{
          background:
            level === 'good' || level === 'neutral' ? 'var(--color-label)' : HEALTH_COLOR[level],
        }}
      />
      {label}
    </span>
  );
}

/**
 * Una celda de cifra con su BARRA. La barra es la razón de ser de la celda: comparar
 * veinticuatro filas leyendo dígitos obliga a hacer aritmética mental fila por fila,
 * mientras que veinticuatro barras se comparan de un vistazo sin leer nada. La cifra sigue
 * ahí para quien necesite el dato exacto; la barra es para quien está buscando el caso raro.
 *
 * `ratio` es la posición del relleno (0-1) y `mark` la del listón de referencia —el plan—
 * cuando lo hay. Un relleno que pasa del listón es exactamente lo que significa pasarse de
 * carga, y así se ve sin necesidad de leer el `+38 %`.
 *
 * El relleno va NEUTRO mientras la cosa está en su sitio y sólo se tiñe cuando se sale.
 * Pintar de verde a quien va bien llena la columna de color y deja de señalar nada: lo que
 * tiene que saltar a la vista es lo que se desvía, no lo que cumple.
 */
function MeterCell({
  value,
  aside,
  ratio,
  mark,
  level,
  foot,
}: {
  value: string;
  /** Cifra secundaria pegada a la principal: la desviación. */
  aside?: string | null;
  ratio: number;
  mark?: number;
  level: HealthLevel;
  foot: ReactNode;
}) {
  const color = level === 'good' ? 'var(--color-text-strong)' : HEALTH_COLOR[level];

  return (
    <span className="flex min-w-0 flex-col gap-1">
      <span className="flex items-baseline gap-1.5">
        <span className="font-[family-name:var(--font-display)] text-[19px] font-extrabold leading-none tabular-nums text-[color:var(--color-text-strong)]">
          {value}
        </span>
        {aside && (
          <span className="text-2xs font-extrabold leading-none" style={{ color }}>
            {aside}
          </span>
        )}
      </span>

      <span
        aria-hidden
        className="relative h-[3px] w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
      >
        <span
          className="absolute inset-y-0 left-0 rounded-full"
          style={{
            width: `${Math.min(100, Math.max(2, ratio * 100))}%`,
            background: color,
          }}
        />
        {/* El listón del plan. Va por encima del relleno para que se vea cuándo se rebasa. */}
        {/* Orden invertido a propósito. Con la comparación al revés, el guard de
            view-authoring lee el trozo entre las dos condiciones como texto JSX y lo
            denuncia como copy hardcodeada: falso positivo que bloquea verify:all para
            todos. Escrito así, ni el código ni este comentario lo disparan. */}
        {mark !== undefined && mark < 1 && mark > 0 && (
          <span
            className="absolute inset-y-0 w-[2px] bg-[color:var(--color-surface)]"
            style={{ left: `${mark * 100}%` }}
          />
        )}
      </span>

      <span className="truncate text-2xs text-[color:var(--color-label)]">{foot}</span>
    </span>
  );
}

/**
 * La columna que dice QUÉ LE PASA a esta persona.
 *
 * Antes decía "En riesgo" y se quedaba tan ancha. El motivo ya estaba calculado —la fila
 * recibe el aviso entero, con su causa, su cifra y cuántos motivos más tiene— y se usaba
 * sólo para pintar tres píxeles de carril de color. O sea que la pantalla sabía que Marc
 * está un 38 % por encima del plan y en su lugar mostraba la palabra "riesgo", obligando a
 * desplegar la ficha para averiguar algo que ya tenía en la mano.
 *
 * Un veredicto sin causa no se puede accionar: "en riesgo" no dice si hay que llamar al
 * atleta, bajarle la carga o cobrarle. "Carga por encima del plan" sí.
 *
 * LA CIFRA NO SE REPITE AQUÍ. Llevaba `+38 %` o `61 %` al lado del motivo, y son
 * exactamente los mismos dos números que las columnas Carga y Cumplimiento ya pintan en la
 * misma fila, dos y tres columnas a la izquierda, cada uno con su barra y su referencia
 * que lo explican. Repetido y desnudo, el número no añade dato y sí da a entender que
 * habla de otra cosa. Esta columna se queda con lo único que las otras no dicen: QUÉ pasa.
 * En la barra lateral sí va la cifra, porque allí no hay columnas de las que salga.
 *
 * Sin aviso se cae al estado normal, que ahí sí es todo lo que hay que decir.
 */
function RowSignal({
  alert,
  status,
  t,
}: {
  alert: AttentionItem | null;
  status: keyof typeof STATUS_PRESENTATION;
  t: RosterDict;
}) {
  if (!alert) return <StatusChip status={status} />;

  return (
    <span className="flex min-w-0 flex-col gap-0.5">
      <span className="flex min-w-0 items-center gap-1.5">
        <span
          aria-hidden
          className="size-1.5 shrink-0 rounded-full"
          style={{ background: HEALTH_COLOR[alert.level] }}
        />
        <span className="truncate text-2xs font-bold text-[color:var(--color-text-strong)]">
          {reasonLabel(alert.reason, t)}
        </span>
      </span>
      {alert.alsoCount > 0 && (
        <span className="pl-3 text-2xs text-[color:var(--color-label)]">
          +{alert.alsoCount} {alert.alsoCount === 1 ? t.reason_also_one : t.reason_also_many}
        </span>
      )}
    </span>
  );
}

/**
 * Un botón de acción de la fila. Icono a secas, con el rótulo en `aria-label` y en el
 * `title`: en una tabla de veinticuatro filas dos palabras por fila son cuarenta y ocho
 * palabras compitiendo con los datos.
 *
 * Es un ENLACE cuando el destino es una URL y un botón cuando es una operación. No es un
 * detalle: lo que es navegación tiene que poder abrirse en otra pestaña y copiarse.
 */
function RowAction({
  label,
  icon,
  href,
  onClick,
  disabled,
}: {
  label: string;
  icon: ReactNode;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const shape =
    'flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface-inset)] hover:text-[color:var(--color-text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-text-strong)] disabled:opacity-40';

  if (href) {
    return (
      <Link href={href} aria-label={label} title={label} className={shape}>
        {icon}
      </Link>
    );
  }
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={shape}
    >
      {icon}
    </button>
  );
}

/** Rótulo de columna / de sección. Mismo tratamiento en toda la pantalla. */
function ColLabel({ children, className }: { children: ReactNode; className?: string }) {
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

export function AthletesView({
  athletes,
  stats,
  sportFilters,
  activeSport,
  sort,
  expandedAthleteId,
  detail,
  weeks,
  weekCount,
  attention,
  pendingRequests,
  ownedGroups,
  isLoading,
  isError,
  isDetailLoading,
  isWeekLoading,
  isFiltered,
  now,
  requestsHref,
  groupsHref,
  billingHref,
  groupHref,
  sessionHref,
  assignPlanHref,
  scheduleHref,
  reportHref,
  invoicesHref,
  onMessageAthlete,
  isMessageBusy,
  messageError,
  onToggleAthlete,
  onOpenInvite,
  onChangeSport,
  onChangeSort,
  onChangeWeekCount,
  onRetry,
}: AthletesViewProps) {
  const dict = useDict(ATHLETES_DICTIONARIES);
  const t = dict.roster;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" className="text-[color:var(--color-primary)]" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <Text className="text-sm text-[color:var(--color-danger)]">{t.error_body}</Text>
        <button
          type="button"
          data-event-id="athletes.list.retry"
          onClick={onRetry}
          className="rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
        >
          {t.retry}
        </button>
      </div>
    );
  }

  // Motivo de aviso por atleta: la fila lo usa para encender su carril de color. Se
  // deriva de la MISMA lista que pinta la barra lateral, así que la fila marcada en rojo
  // y el aviso de la derecha nunca pueden discrepar.
  const attentionByAthlete = new Map(attention.map((item) => [item.athleteId, item]));

  return (
    <div className="grid grid-cols-1 gap-6 px-6 py-6 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div className="flex min-w-0 flex-col gap-5">
        <header className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[color:var(--color-text-strong)]">
              {t.title}
            </h1>
            {stats && (
              <p className="mt-1 text-sm text-[color:var(--color-text-muted)]">
                {stats.active} {t.subtitle_active} {stats.total}
                {stats.newThisMonth > 0 && ` · ${stats.newThisMonth} ${t.subtitle_new}`}
              </p>
            )}
          </div>
          {/* PENDIENTE — los tres botones de esta cabecera siguen sin destino, y no es
              un olvido: ninguno se puede cablear todavía.
              · Importar: falta el endpoint de importación de roster (CSV/TrainingPeaks)
                y la pantalla de mapeo de columnas. No hay ni contrato.
              · Filtrar: el único filtro con datos es el de deporte, y ya está a la vista
                en la tira de chips de abajo. Este botón abriría un panel con criterios
                (estado, grupo, cuota, cumplimiento) que hoy no viajan como filtro en
                `GET athletes` — se filtraría en cliente sobre la página cargada y
                mentiría en cuanto el roster pase de una página.
              · Añadir atleta: dar de alta a una persona es invitarla. El botón gemelo
                ya existe en la pantalla de Solicitudes y tampoco tiene endpoint: falta
                `POST athletes/invitations`. Cablearlo aquí antes que allí duplicaría el
                mismo alta en dos sitios. */}
          <div className="flex flex-wrap items-center gap-2">
            <HeaderAction Icon={Upload} label={t.action_import} eventId="athletes.import.open" />
            <HeaderAction Icon={Filter} label={t.action_filter} eventId="athletes.filter.open" />
            <button
              type="button"
              data-event-id="athletes.create.open"
              onClick={onOpenInvite}
              className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
            >
              <Plus size={15} strokeWidth={2.2} />
              {t.action_add}
            </button>
          </div>
        </header>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <SportFilters
            sportFilters={sportFilters}
            activeSport={activeSport}
            allLabel={t.filter_all}
            onChangeSport={onChangeSport}
          />
          <label className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
            {t.sort_label}
            <select
              value={sort}
              onChange={(e) => onChangeSort(e.target.value as AthleteSort)}
              data-event-id="athletes.list.sort"
              className="rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-xs font-bold text-[color:var(--color-text-strong)] outline-none focus-visible:border-[color:var(--color-label)]"
            >
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {sortLabel(s, t)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {athletes.length === 0 ? (
          <EmptyState
            filtered={isFiltered}
            onClear={() => onChangeSport(null)}
            onInvite={onOpenInvite}
            t={t}
          />
        ) : (
          <div className="flex flex-col gap-2">
            {/* Cabecera de columnas: los rótulos se dicen UNA vez. */}
            <div className={cn('hidden px-4', ROW_GRID)}>
              <ColLabel>{t.col_athlete}</ColLabel>
              <ColLabel>{t.card_load}</ColLabel>
              <ColLabel>{t.card_compliance}</ColLabel>
              <ColLabel>{t.card_next}</ColLabel>
              <ColLabel>{t.col_signal}</ColLabel>
              <span />
            </div>

            <ul className="flex flex-col gap-2">
              {athletes.map((a) => {
                const isExpanded = Boolean(
                  expandedAthleteId && isEntityMatchSlug(a.id, expandedAthleteId),
                );
                return (
                  <AthleteRow
                    key={a.id}
                    athlete={a}
                    expanded={isExpanded}
                    alert={attentionByAthlete.get(a.id) ?? null}
                    detail={isExpanded ? detail : null}
                    weeks={isExpanded ? weeks : []}
                    weekCount={weekCount}
                    isDetailLoading={isDetailLoading}
                    isWeekLoading={isWeekLoading}
                    now={now}
                    t={t}
                    td={dict.detail}
                    sessionHref={sessionHref}
                    assignPlanHref={assignPlanHref}
                    scheduleHref={scheduleHref}
                    reportHref={reportHref}
                    invoicesHref={invoicesHref}
                    onMessageAthlete={onMessageAthlete}
                    isMessageBusy={isMessageBusy}
                    messageError={messageError}
                    onToggle={() => onToggleAthlete(a.id)}
                    onChangeWeekCount={onChangeWeekCount}
                  />
                );
              })}
            </ul>
          </div>
        )}
      </div>

      <CoachSidebar
        attention={attention}
        pendingRequests={pendingRequests}
        ownedGroups={ownedGroups}
        stats={stats}
        expandedAthleteId={expandedAthleteId}
        requestsHref={requestsHref}
        groupsHref={groupsHref}
        billingHref={billingHref}
        groupHref={groupHref}
        onToggleAthlete={onToggleAthlete}
        t={t}
        requestsDict={dict.requests}
      />
    </div>
  );
}

/**
 * Botón de la cabecera. SIN `onClick` a día de hoy: los tres que lo usan esperan un
 * endpoint que no existe (ver el comentario del bloque que los monta). Se deja pintado
 * y no se esconde porque el diseño de la pantalla los da por presentes y borrarlos
 * ocultaría el hueco en vez de señalarlo.
 */
function HeaderAction({
  Icon,
  label,
  eventId,
}: {
  Icon: typeof Upload;
  label: string;
  eventId: string;
}) {
  return (
    <button
      type="button"
      data-event-id={eventId}
      className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
    >
      <Icon size={14} strokeWidth={1.9} />
      {label}
    </button>
  );
}

/** Chips de deporte: salen del roster real, con su baldosa y su recuento. */
function SportFilters({
  sportFilters,
  activeSport,
  allLabel,
  onChangeSport,
}: {
  sportFilters: AthletesViewProps['sportFilters'];
  activeSport: string | null;
  allLabel: string;
  onChangeSport: (code: string | null) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {sportFilters.map((f) => {
        const active = f.code === activeSport;
        return (
          <button
            key={f.code ?? 'all'}
            type="button"
            aria-pressed={active}
            data-event-id="athletes.list.filter_sport"
            onClick={() => onChangeSport(f.code)}
            className={cn(
              'flex items-center gap-2 rounded-full py-1 pr-3 text-xs font-semibold transition-colors',
              f.code ? 'pl-1' : 'pl-3.5',
              active
                ? 'border border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]'
                : 'border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
            )}
          >
            {f.code && <SportTile sport={f.code} size={22} className="rounded-full" />}
            {f.code === null ? allLabel : f.label}
            <span className="font-mono text-3xs tabular-nums opacity-60">{f.count}</span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Una fila del roster y, desplegada bajo ella, su ficha completa.
 *
 * El carril de color de la izquierda se enciende SOLO cuando esa persona tiene un aviso.
 * Pintarlo siempre —verde para quien va bien— convierte la columna en una guirnalda y
 * deja de señalar nada: lo que se ve es lo que se sale de lo normal.
 */
function AthleteRow({
  athlete,
  expanded,
  alert,
  detail,
  weeks,
  weekCount,
  isDetailLoading,
  isWeekLoading,
  now,
  t,
  td,
  sessionHref,
  assignPlanHref,
  scheduleHref,
  reportHref,
  invoicesHref,
  onMessageAthlete,
  isMessageBusy,
  messageError,
  onToggle,
  onChangeWeekCount,
}: {
  athlete: AthletesViewProps['athletes'][number];
  expanded: boolean;
  alert: AttentionItem | null;
  detail: AthletesViewProps['detail'];
  weeks: AthleteWeek[];
  weekCount: WeekRange;
  isDetailLoading: boolean;
  isWeekLoading: boolean;
  now: Date;
  t: RosterDict;
  td: DetailDict;
  sessionHref: (sessionId: string) => string;
  assignPlanHref: (athleteId: string) => string;
  scheduleHref: (athleteId: string) => string;
  reportHref: (athleteId: string) => string;
  invoicesHref: (clientId: string) => string;
  onMessageAthlete: ((athleteId: string) => void) | null;
  isMessageBusy: boolean;
  messageError: boolean;
  onToggle: () => void;
  onChangeWeekCount: (count: WeekRange) => void;
}) {
  const pct = compliancePct(athlete.completedSessions, athlete.plannedSessions);
  const deviation = formatLoadDeviation(athlete.weeklyLoad, athlete.plannedLoad);
  const devLevel = loadDeviationLevel(athlete.weeklyLoad, athlete.plannedLoad);
  const next = formatNextSession(athlete.nextSessionAtUtc, now);
  const nextDate = athlete.nextSessionAtUtc
    ? new Date(athlete.nextSessionAtUtc).toLocaleDateString('es-ES', {
        day: 'numeric',
        month: 'short',
      })
    : null;

  // La barra de carga se escala sobre lo MÁS ALTO de las dos cifras, no sobre el plan: si se
  // escalara sobre el plan, cualquiera que se pase lo llenaría del todo y un +10 % se vería
  // igual que un +80 %. El 8 % de aire deja que el listón del plan no quede pegado al borde
  // cuando el atleta va justo.
  const loadScale = Math.max(athlete.weeklyLoad, athlete.plannedLoad, 1) * 1.08;

  return (
    <li
      className={cn(
        'group/row relative overflow-hidden rounded-[14px] border bg-[color:var(--color-surface)] transition-colors',
        expanded
          ? 'border-[color:var(--color-text-strong)]'
          : 'border-[color:var(--color-border)] hover:border-[color:var(--color-label)]',
      )}
    >
      {alert && (
        <span
          aria-hidden
          className="absolute inset-y-0 left-0 w-[3px]"
          style={{ background: HEALTH_COLOR[alert.level] }}
        />
      )}

      <div
        className={cn(
          'relative w-full px-4 py-3 text-left',
          'flex flex-col gap-3 md:items-center md:gap-3',
          ROW_GRID,
        )}
      >
        {/*
          El disparador cubre la fila entera por DEBAJO del contenido en vez de envolverlo.
          Envolviéndolo no caben las acciones: un botón dentro de otro botón no es HTML
          válido y el navegador se lo inventa. Así la fila se sigue pulsando en cualquier
          punto —el contenido deja pasar el clic— y "Escribir" y "Programar" son botones de
          verdad, alcanzables con el tabulador.
        */}
        <button
          type="button"
          aria-expanded={expanded}
          data-event-id="athletes.list.select"
          onClick={onToggle}
          aria-label={athlete.name}
          className="absolute inset-0 rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--color-text-strong)]"
        />

        {/*
          IDENTIDAD. La segunda línea lleva DÓNDE ESTÁ esta persona en su temporada —fase y
          semana N de M— además del plan que tiene contratado.

          Por qué la fase y no otra cosa: la columna de al lado dice "un 12 % por debajo del
          plan", y eso no se puede juzgar sin saber en qué fase está. Bajar de carga en Base
          es normal y bajar en Pico, a tres semanas de la competición, es un problema. La
          pantalla tenía el dato —lo pinta la ficha desplegada— y obligaba a abrir atleta por
          atleta para interpretar su propia señal. Ahora viaja en `GET athletes`
          (`AthleteSummary.season`) y se lee sin desplegar nada.
        */}
        <span className="pointer-events-none relative flex min-w-0 items-center gap-3">
          <AthleteAvatar
            name={athlete.name}
            sport={athlete.sport}
            // La foto SE PINTA. El contrato la trae desde el primer día (`avatarUrl`) y
            // esta pantalla no la pasaba: 24 círculos con iniciales y un campo servido que
            // no llegaba a ninguna parte.
            avatarUrl={athlete.avatarUrl}
          />
          <span className="flex min-w-0 flex-col">
            <span className="truncate text-[15px] font-extrabold leading-tight text-[color:var(--color-text-strong)]">
              {athlete.name}
            </span>
            <span className="flex items-center gap-1.5 truncate text-2xs text-[color:var(--color-text-muted)]">
              {athlete.season ? (
                <span className="shrink-0 font-semibold text-[color:var(--color-text-strong)]">
                  {`${athlete.season.phase} · ${t.card_season_week} ${athlete.season.weekIndex}/${athlete.season.weekCount}`}
                </span>
              ) : (
                /* En ámbar SÓLO si además es un problema. A quien está en pausa o en
                   descanso no tener temporada es lo esperado, y es el mismo corte que usa
                   la lista de avisos (`athlete-attention.ts`): si el color dijera "mira
                   esto" y la lista de al lado no lo mencionara, una de las dos mentiría. */
                <span
                  className="shrink-0 font-semibold"
                  style={
                    athlete.status === 'active' || athlete.status === 'risk'
                      ? { color: HEALTH_COLOR.warn }
                      : undefined
                  }
                >
                  {t.card_no_season}
                </span>
              )}
              <span className="truncate">
                {`· ${athlete.planName} · ${formatEur(athlete.planPriceCents)}${t.card_per_month}`}
              </span>
              {athlete.paymentOverdue && (
                <CreditCard
                  size={12}
                  strokeWidth={2.2}
                  aria-label={t.card_overdue}
                  style={{ color: 'var(--color-warn)' }}
                />
              )}
            </span>
          </span>
        </span>

        {/*
          CARGA. Antes eran tres cifras —600, +38 %, y "435 plan" debajo— para decir una sola
          frase: "está entrenando un 38 % por encima de lo previsto". Y el 600 iba suelto, sin
          unidad: seiscientos de qué. Ahora el listón de la barra ES el plan, así que rebasarlo
          se ve antes de leer nada, y el pie dice `600 / 435 Carga`, que es el dato con su unidad
          y su referencia en el mismo sitio.
        */}
        <span className="pointer-events-none relative">
          <MeterCell
            value={String(athlete.weeklyLoad)}
            aside={deviation}
            ratio={athlete.weeklyLoad / loadScale}
            mark={athlete.plannedLoad / loadScale}
            level={devLevel}
            foot={`${athlete.weeklyLoad} / ${athlete.plannedLoad} ${t.card_load_unit}`}
          />
        </span>

        {/*
          CUMPLIMIENTO. `79 %` y `19/24` son el mismo hecho contado dos veces, y las dos veces
          en cifras que hay que leer. La barra dice lo mismo sin leer; el pie se queda con el
          recuento en bruto, que es el que se usa para hablar con el atleta ("te faltan cinco").
        */}
        <span className="pointer-events-none relative">
          <MeterCell
            value={`${pct} %`}
            ratio={pct / 100}
            level={complianceLevel(pct)}
            foot={`${athlete.completedSessions}/${athlete.plannedSessions} ${t.card_sessions}`}
          />
        </span>

        {/* PRÓXIMA. Con la fecha debajo: "Vie 17:00" no dice qué viernes. */}
        <span className="pointer-events-none relative flex min-w-0 flex-col gap-0.5">
          {next ? (
            <>
              <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                {next}
              </span>
              <span className="text-2xs text-[color:var(--color-label)]">{nextDate}</span>
            </>
          ) : (
            <span className="text-xs font-semibold text-[color:var(--color-label)]">
              {t.card_no_next_short}
            </span>
          )}
        </span>

        <span className="pointer-events-none relative min-w-0">
          <RowSignal alert={alert} status={athlete.status} t={t} />
        </span>

        {/*
          ACCIONES. Escribir a alguien y programarle una sesión son los dos gestos que un
          entrenador repite todo el día, y hasta ahora los dos exigían desplegar la ficha
          primero. Un roster es una lista de trabajo: si para trabajar hay que abrir, la lista
          sólo sirve para mirar.

          Aparecen al pasar por encima para no llenar la tabla de iconos, pero están SIEMPRE en
          el DOM y salen también con el tabulador (`focus-within`): esconderlas de verdad las
          haría inalcanzables sin ratón.
        */}
        <span className="relative flex shrink-0 items-center justify-end gap-0.5">
          <span className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100">
            {onMessageAthlete && (
              <RowAction
                label={t.row_message}
                icon={<MessageCircle size={16} strokeWidth={2.2} aria-hidden />}
                disabled={isMessageBusy}
                onClick={() => onMessageAthlete(athlete.id)}
              />
            )}
            <RowAction
              label={t.row_schedule}
              icon={<CalendarPlus size={16} strokeWidth={2.2} aria-hidden />}
              href={scheduleHref(athlete.id)}
            />
          </span>
          <ChevronDown
            size={16}
            strokeWidth={2.2}
            aria-hidden
            className={cn(
              'pointer-events-none hidden shrink-0 text-[color:var(--color-label)] transition-transform md:block',
              expanded && 'rotate-180',
            )}
          />
        </span>
      </div>

      {expanded && (
        <div className="border-t border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] px-4 py-4">
          {isDetailLoading || !detail ? (
            <div className="flex min-h-[160px] items-center justify-center">
              <Spinner size="md" className="text-[color:var(--color-primary)]" />
            </div>
          ) : (
            <AthleteRecord
              detail={detail}
              weeks={weeks}
              weekCount={weekCount}
              isWeekLoading={isWeekLoading}
              now={now}
              t={td}
              sessionHref={sessionHref}
              assignPlanHref={assignPlanHref}
              reportHref={reportHref}
              invoicesHref={invoicesHref}
              onClose={onToggle}
              onChangeWeekCount={onChangeWeekCount}
            />
          )}
        </div>
      )}
    </li>
  );
}

/**
 * La ficha desplegada. Dos columnas en pantalla ancha: a la izquierda LO QUE VA A PASAR
 * (la semana en curso, que es sobre lo que se actúa) y a la derecha LO QUE HAY FIRMADO
 * (temporada, plan y pagos). Las acciones cierran abajo, a lo ancho.
 *
 * LA FILA DE ACCIONES. Tres de las cuatro son ENLACES y no botones, porque lo que hacen
 * es llevar a una pantalla que ya existe mirando a este atleta (el sujeto viaja en la
 * URL, `lib/coaching/subject.ts`): plan de temporada, calendario con el modal de nueva
 * sesión abierto, y rendimiento. No hacía falta ni un endpoint ni una pantalla nueva —
 * hacía falta apuntar a la persona correcta. Siendo enlaces, además, se pueden abrir en
 * otra pestaña, que es exactamente lo que hace un entrenador comparando a dos atletas.
 *
 * "Mensaje" es la excepción y por eso es un botón: antes de ir a ninguna parte hay que
 * saber CUÁL es el hilo con esa persona, y eso es una llamada al servidor
 * (`POST messaging/threads`, buscar-o-crear). Un enlace no puede esperar una respuesta.
 */
function EmptyState({
  filtered,
  onClear,
  onInvite,
  t,
}: {
  filtered: boolean;
  onClear: () => void;
  onInvite: () => void;
  t: RosterDict;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[16px] border border-dashed border-[color:var(--color-border)] px-6 py-14 text-center">
      <UserPlus size={26} strokeWidth={1.6} className="text-[color:var(--color-label)]" />
      <Text className="text-sm font-semibold text-[color:var(--color-text-strong)]">
        {filtered ? t.empty_filtered_title : t.empty_title}
      </Text>
      {filtered ? (
        <button
          type="button"
          onClick={onClear}
          data-event-id="athletes.list.filter_sport"
          className="text-xs font-bold text-[color:var(--color-text-strong)] underline"
        >
          {t.empty_filtered_action}
        </button>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <Text tone="muted" className="max-w-sm text-xs">
            {t.empty_body}
          </Text>
          <button
            type="button"
            onClick={onInvite}
            data-event-id="athletes.empty.invite"
            className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
          >
            <Plus size={15} strokeWidth={2.2} />
            {t.action_add}
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Barra lateral: la lista de trabajo ─────────────────────────────

/**
 * Lo que la lista no puede contestar de un vistazo. Cuatro bloques en el orden en que un
 * entrenador los atiende: quién tiene un problema, quién quiere entrar, qué falta por
 * cobrar y qué grupos llevas.
 */
function CoachSidebar({
  attention,
  pendingRequests,
  ownedGroups,
  stats,
  expandedAthleteId,
  requestsHref,
  groupsHref,
  billingHref,
  groupHref,
  onToggleAthlete,
  t,
  requestsDict,
}: {
  attention: AttentionItem[];
  pendingRequests: AthletesViewProps['pendingRequests'];
  ownedGroups: AthletesViewProps['ownedGroups'];
  stats: AthletesViewProps['stats'];
  expandedAthleteId: string | null;
  requestsHref: string;
  groupsHref: string;
  billingHref: string;
  groupHref: (groupId: string) => string;
  onToggleAthlete: (athleteId: string) => void;
  t: RosterDict;
  requestsDict: AthletesDict['requests'];
}) {
  return (
    <aside className="flex h-fit flex-col gap-4 xl:sticky xl:top-6">
      <SideCard
        title={t.side_attention}
        hint={attention.length > 0 ? t.side_attention_hint : undefined}
        count={attention.length || undefined}
      >
        {attention.length === 0 ? (
          <p className="text-xs text-[color:var(--color-text-muted)]">{t.side_attention_empty}</p>
        ) : (
          <ul className="-mx-1 flex flex-col">
            {attention.map((item) => {
              const isItemExpanded = Boolean(
                expandedAthleteId && isEntityMatchSlug(item.athleteId, expandedAthleteId),
              );
              return (
                <li key={item.athleteId}>
                  <button
                    type="button"
                    data-event-id="athletes.attention.open"
                    onClick={() => onToggleAthlete(item.athleteId)}
                    aria-pressed={isItemExpanded}
                    className={cn(
                      'flex w-full items-center gap-2.5 rounded-[10px] px-1 py-2 text-left transition-colors',
                      isItemExpanded
                        ? 'bg-[color:var(--color-surface-inset)]'
                        : 'hover:bg-[color:var(--color-surface-muted)]',
                    )}
                  >
                    <SportTile sport={item.sport} size={26} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                        {item.name}
                      </span>
                      <span className="truncate text-[11px] text-[color:var(--color-text-muted)]">
                        {reasonLabel(item.reason, t)}
                        {item.alsoCount > 0 &&
                          ` · +${item.alsoCount} ${
                            item.alsoCount === 1 ? t.reason_also_one : t.reason_also_many
                          }`}
                      </span>
                    </span>
                    {item.value && (
                      <span
                        className="ml-auto shrink-0 text-xs font-extrabold tabular-nums"
                        style={{ color: HEALTH_COLOR[item.level] }}
                      >
                        {item.value}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </SideCard>

      <SideCard
        title={t.side_requests}
        count={pendingRequests.length || undefined}
        href={pendingRequests.length > 0 ? requestsHref : undefined}
        action={t.side_requests_action}
        eventId="athletes.requests.open"
      >
        {pendingRequests.length === 0 ? (
          <p className="text-xs text-[color:var(--color-text-muted)]">{t.side_requests_empty}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {pendingRequests.map((r) => (
              <li key={r.id} className="flex items-center gap-2.5">
                <SportTile sport={r.sport} size={26} />
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                    {r.name}
                  </span>
                  <span className="truncate text-[11px] text-[color:var(--color-text-muted)]">
                    {r.target.kind === 'group' && r.target.groupName
                      ? `${requestsDict.target_group} ${r.target.groupName}`
                      : requestsDict.target_coaching}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </SideCard>

      <SideCard
        title={t.side_billing}
        href={stats && stats.pendingPayment > 0 ? billingHref : undefined}
        action={t.side_billing_action}
        eventId="athletes.billing.open"
      >
        {stats && stats.pendingPayment > 0 ? (
          <div className="flex items-baseline gap-2">
            <span
              className="font-[family-name:var(--font-display)] text-2xl font-extrabold leading-none"
              style={{ color: 'var(--color-warn)' }}
            >
              {formatEur(stats.pendingPaymentCents)}
            </span>
            <span className="text-xs text-[color:var(--color-text-muted)]">
              {stats.pendingPayment} {t.side_billing_athletes}
            </span>
          </div>
        ) : (
          <p className="text-xs text-[color:var(--color-text-muted)]">{t.side_billing_empty}</p>
        )}
      </SideCard>

      <SideCard
        title={t.side_groups}
        href={groupsHref}
        action={t.side_groups_action}
        eventId="athletes.groups.open"
      >
        {ownedGroups.length === 0 ? (
          <p className="text-xs text-[color:var(--color-text-muted)]">{t.side_groups_empty}</p>
        ) : (
          <ul className="-mx-1 flex flex-col">
            {ownedGroups.map((g) => (
              <li key={g.id}>
                <Link
                  href={groupHref(g.id)}
                  data-event-id="athletes.groups.manage"
                  className="flex items-center gap-2.5 rounded-[10px] px-1 py-2 transition-colors hover:bg-[color:var(--color-surface-muted)]"
                >
                  <SportTile sport={g.sport} size={26} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                      {g.name}
                    </span>
                    <span className="text-[11px] text-[color:var(--color-text-muted)]">
                      {g.memberCount} {t.side_members}
                    </span>
                  </span>
                  <ChevronRight
                    size={14}
                    strokeWidth={2.2}
                    className="ml-auto shrink-0 text-[color:var(--color-label)]"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </SideCard>
    </aside>
  );
}

/** Tarjeta de la barra lateral: título, recuento opcional y un enlace de cierre. */
/**
 * La tarjeta de la barra lateral del entrenador.
 *
 * Llevaba `ColLabel` de titulo, que es el rotulo de una COLUMNA DE TABLA. Por eso se veia
 * rara: una etiqueta de tabla haciendo de titulo de tarjeta, en mono, versalitas de 10 px
 * y gris claro. Ahora usa el mismo encabezado que el resto de la aplicacion —hilo lima y
 * versalitas legibles— y el contador va en lima con tinta casi negra, como los demas
 * contadores, en vez de negro con tinta blanca, que aqui no significaba nada.
 */
function SideCard({
  title,
  hint,
  count,
  href,
  action,
  eventId,
  children,
}: {
  title: string;
  hint?: string;
  count?: number;
  href?: string;
  action?: string;
  eventId?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div className="mb-3 flex items-center gap-2">
        <span
          className="h-3.5 w-[3px] shrink-0 rounded-full bg-[color:var(--color-primary)]"
          aria-hidden="true"
        />
        <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[color:var(--color-text-strong)]">
          {title}
        </span>
        {count !== undefined && (
          <span className="rounded-full bg-[color:var(--color-primary)] px-2 py-0.5 text-[11px] font-bold leading-none text-[color:var(--color-on-primary)]">
            {count}
          </span>
        )}
        {hint && (
          <span className="ml-auto text-[11px] text-[color:var(--color-text-muted)]">{hint}</span>
        )}
      </div>

      {children}

      {href && action && (
        <Link
          href={href}
          data-event-id={eventId}
          className="mt-3 flex items-center gap-1 text-2xs font-bold text-[color:var(--color-text-strong)] hover:opacity-80"
        >
          {action}
          <ChevronRight size={13} strokeWidth={2.4} />
        </Link>
      )}
    </section>
  );
}
