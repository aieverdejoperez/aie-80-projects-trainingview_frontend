// figma-frame: /athletes/groups/[groupId]
//
// Detalle de grupo: quiénes son, cómo van y qué puedes hacer con ellos.
// Referencia visual: Figma 19087-7466 (`5k · Muro del club`), de donde salen la tabla
// del club a la derecha y el bloque de cabecera.
//
// Por qué esta pantalla existe: en la rejilla de grupos el botón "Gestionar" no llevaba
// a ningún sitio. Un grupo de 42 miembros del que solo se ven tres iniciales y un
// recuento no se puede gestionar — no sabes quién ha dejado de entrenar.
//
// La tabla de miembros usa los MISMOS umbrales de cumplimiento que el roster
// (`lib/athlete-health.ts`), así que un 88 % significa lo mismo en las dos pantallas.

'use client';

import { ATHLETES_DICTIONARIES, type AthletesDict } from '@/lib/i18n/dictionaries/athletes';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { defaultSportColor, sportGlyphForCode } from '@/shared/sports-catalog';
import { Spinner, SportTile, Text } from '@/shared/ui';
import {
  ArrowLeft,
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  Globe,
  Lock,
  MessageCircle,
  Search,
  Settings,
  UserPlus,
} from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { AthleteWeek } from '../api/contracts/athlete-week.contract';
import type {
  AthleteDetail,
  GroupMember,
  GroupMemberRole,
} from '../api/contracts/athletes.contract';
import {
  HEALTH_COLOR,
  complianceLevel,
  compliancePct,
  formatRelative,
} from '../lib/athlete-health';
import { AthleteAvatar } from './athlete-avatar';
import type { AthleteGroupDetailViewProps, MemberSort } from './athlete-group-detail-view-props';
import { AthleteRecord } from './athlete-record-panel';
import type { WeekRange } from './athletes-view-props';

type GDict = AthletesDict['group_detail'];

const SORTS: MemberSort[] = ['volume', 'compliance', 'name', 'recent'];

/**
 * Acción de una fila de miembro: icono a secas, con el rótulo en `aria-label` y `title`.
 * Es EXACTAMENTE la misma pieza que `RowAction` en el roster —mismo tamaño, mismo halo,
 * mismo criterio de enlace-vs-botón— porque es la misma acción sobre la misma persona.
 */
function MemberAction({
  label,
  icon,
  eventId,
  href,
  onClick,
  disabled,
}: {
  label: string;
  icon: ReactNode;
  eventId: string;
  href?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const shape =
    'flex size-7 items-center justify-center rounded-full text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface-inset)] hover:text-[color:var(--color-text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-text-strong)] disabled:opacity-40';

  if (href) {
    return (
      <Link href={href} aria-label={label} title={label} data-event-id={eventId} className={shape}>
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
      data-event-id={eventId}
      className={shape}
    >
      {icon}
    </button>
  );
}

function sortLabel(s: MemberSort, t: GDict): string {
  if (s === 'compliance') return t.sort_compliance;
  if (s === 'name') return t.sort_name;
  if (s === 'recent') return t.sort_recent;
  return t.sort_volume;
}

function roleLabel(role: GroupMemberRole, t: GDict): string {
  if (role === 'owner') return t.role_owner;
  if (role === 'coach') return t.role_coach;
  return t.role_member;
}

function initials(name: string): string {
  return name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}

function Avatar({ name, size = 34 }: { name: string; size?: number }) {
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.36 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] font-bold text-[color:var(--color-surface)]"
    >
      {initials(name)}
    </span>
  );
}

export function AthleteGroupDetailView({
  group,
  members,
  leaderboard,
  sort,
  query,
  isLoading,
  isError,
  isNotFound,
  now,
  backHref,
  expandedMemberId,
  athleteHref,
  memberDetail,
  memberWeeks,
  memberWeekCount,
  isMemberDetailLoading,
  isMemberWeekLoading,
  sessionHref,
  assignPlanHref,
  scheduleHref,
  reportHref,
  invoicesHref,
  onMessageAthlete,
  isMessageBusy,
  messageError,
  onMessageGroup,
  isGroupMessageBusy,
  groupMessageError,
  onOpenSettings,
  onChangeMemberWeekCount,
  onToggleMember,
  onOpenInvite,
  onChangeSort,
  onChangeQuery,
  onRetry,
}: AthleteGroupDetailViewProps) {
  const dict = useDict(ATHLETES_DICTIONARIES);
  const t = dict.group_detail;
  const g = dict.groups;

  if (isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Spinner size="lg" className="text-[color:var(--color-primary)]" />
      </div>
    );
  }

  // 404 y error de red son cosas distintas y se dicen distinto: en el primero no hay
  // nada que reintentar, así que no se ofrece un botón que no va a arreglar nada.
  if (isNotFound || (!group && !isError)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <Text className="text-sm font-bold text-[color:var(--color-text-strong)]">
          {t.not_found_title}
        </Text>
        <Text tone="muted" className="text-xs">
          {t.not_found_body}
        </Text>
        <BackLink href={backHref} label={t.back} />
      </div>
    );
  }

  if (isError || !group) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <Text className="text-sm text-[color:var(--color-danger)]">{t.error_body}</Text>
        <button
          type="button"
          data-event-id="athletes.group.retry"
          onClick={onRetry}
          className="rounded-[10px] border border-[color:var(--color-border)] px-4 py-2.5 text-sm font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
        >
          {t.retry}
        </button>
      </div>
    );
  }

  const glyph = sportGlyphForCode(group.sport);
  const tint = defaultSportColor(glyph ?? group.sport);
  const avgCompliance = members.length
    ? Math.round(
        members.reduce((acc, m) => acc + compliancePct(m.completedSessions, m.plannedSessions), 0) /
          members.length,
      )
    : 0;

  return (
    <div className="flex flex-col gap-5 px-6 py-6">
      <BackLink href={backHref} label={t.back} />

      {/* Cabecera del grupo: identidad + acciones. SIN tarjeta: es el título de la
          página, no una ficha más. Una caja blanca sobre el lienzo blanco sólo añade
          un borde que no separa nada y roba 40px de alto. */}
      <header className="flex flex-wrap items-start gap-4">
        <SportTile sport={group.sport} size={56} label={group.sportLabel} />

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-extrabold text-[color:var(--color-text-strong)]">
            {group.name}
          </h1>
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-strong)]">
              {group.sportLabel}
            </span>
            <span className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] px-2.5 py-1 text-2xs font-semibold text-[color:var(--color-text-muted)]">
              {group.visibility === 'private' ? <Lock size={11} /> : <Globe size={11} />}
              {group.visibility === 'private' ? g.visibility_private : g.visibility_public}
            </span>
          </div>
          {group.description && (
            <p className="text-sm text-[color:var(--color-text-muted)]">{group.description}</p>
          )}
        </div>

        {/* Las tres acciones del grupo YA tienen destino:
            · Mensaje al grupo → `POST messaging/threads { groupId }`. El hilo queda
              LIGADO al grupo (`Thread.groupId`), así que las altas y bajas cambian solas
              quién lo recibe: no es una lista de destinatarios copiada el día que se abrió.
            · Ajustes → `PATCH athletes/groups/{id}` (nombre, descripción, visibilidad).
              Sólo para el propietario: por eso el botón no existe si no lo eres, en vez
              de existir y contestar 403.
            · Invitar → `POST athletes/invitations` con el grupo precargado. */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <HeaderAction
            Icon={MessageCircle}
            label={isGroupMessageBusy ? t.message_all_opening : t.message_all}
            eventId="athletes.group.message_all"
            onClick={onMessageGroup}
            busy={isGroupMessageBusy}
          />
          {/* El fallo se dice junto al botón que lo produjo, no en un aviso global. */}
          {groupMessageError && (
            <span role="alert" className="text-2xs font-bold text-[color:var(--color-danger)]">
              {t.message_all_error}
            </span>
          )}
          {onOpenSettings && (
            <HeaderAction
              Icon={Settings}
              label={t.settings}
              eventId="athletes.group.settings"
              onClick={onOpenSettings}
            />
          )}
          <button
            type="button"
            data-event-id="athletes.group.invite"
            onClick={onOpenInvite}
            className="flex items-center gap-1.5 rounded-full bg-[color:var(--color-primary)] px-4 py-2.5 text-xs font-bold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90"
          >
            <UserPlus size={15} strokeWidth={2} />
            {t.invite}
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* Tres cifras del grupo, no doce. En LÍNEA y sin tarjeta: son un dato de
              contexto, no el contenido de la página —el contenido es la tabla de
              miembros—, así que ocupan una tira y no tres cajas de 70px. */}
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            <GroupStat label={t.stat_members} value={String(group.memberCount)} />
            <GroupStat label={t.stat_activities} value={String(group.weeklyActivityCount)} />
            <GroupStat
              label={t.stat_compliance}
              value={`${avgCompliance} %`}
              tone={HEALTH_COLOR[complianceLevel(avgCompliance)]}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]">
              {t.members_title}
            </h2>
            {/* `flex-wrap` y un buscador que ENCOGE: con `w-40` fijo y sin permitir salto,
                el par buscador + orden se salía 48 px del ancho en un móvil de 390 px. */}
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="flex min-w-0 flex-1 items-center gap-2 rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 focus-within:border-[color:var(--color-primary)] sm:flex-none">
                <Search
                  size={14}
                  strokeWidth={2}
                  className="shrink-0 text-[color:var(--color-label)]"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => onChangeQuery(e.target.value)}
                  placeholder={t.search_placeholder}
                  aria-label={t.search_placeholder}
                  data-event-id="athletes.group.search_members"
                  className="w-full min-w-0 bg-transparent text-xs text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)] sm:w-40"
                />
              </span>
              <label className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
                {t.sort_label}
                <select
                  value={sort}
                  onChange={(e) => onChangeSort(e.target.value as MemberSort)}
                  data-event-id="athletes.group.sort_members"
                  className="rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-xs font-bold text-[color:var(--color-text-strong)] outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
                >
                  {SORTS.map((s) => (
                    <option key={s} value={s}>
                      {sortLabel(s, t)}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>

          {members.length === 0 ? (
            <div className="rounded-[14px] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center">
              <Text tone="muted" className="text-xs">
                {t.empty_search}
              </Text>
            </div>
          ) : (
            <MembersTable
              members={members}
              unit={group.volumeUnit}
              now={now}
              expandedMemberId={expandedMemberId}
              athleteHref={athleteHref}
              onToggleMember={onToggleMember}
              t={t}
              ficha={{
                detail: memberDetail,
                weeks: memberWeeks,
                weekCount: memberWeekCount,
                isDetailLoading: isMemberDetailLoading,
                isWeekLoading: isMemberWeekLoading,
                detailDict: dict.detail,
                sessionHref,
                assignPlanHref,
                scheduleHref,
                reportHref,
                invoicesHref,
                onMessageAthlete,
                isMessageBusy,
                messageError,
                onChangeWeekCount: onChangeMemberWeekCount,
              }}
            />
          )}
        </div>

        <Leaderboard rows={leaderboard} unit={group.volumeUnit} t={t} />
      </div>
    </div>
  );
}

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      data-event-id="athletes.groups.open"
      className="flex w-fit items-center gap-1.5 text-xs font-bold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
    >
      <ArrowLeft size={14} strokeWidth={2.2} />
      {label}
    </Link>
  );
}

/**
 * Acción de la cabecera del grupo.
 *
 * `onClick` es OBLIGATORIO en el tipo (aunque admita `null`): antes el componente ni
 * siquiera aceptaba manejador, así que "Mensaje al grupo" y "Ajustes" se pintaban vivos,
 * se pulsaban, emitían su evento de analítica y no hacían nada. Un botón que no puede
 * hacer nada se DESHABILITA; nunca se pinta como si pudiera.
 */
function HeaderAction({
  Icon,
  label,
  eventId,
  onClick,
  busy = false,
}: {
  Icon: typeof Settings;
  label: string;
  eventId: string;
  onClick: (() => void) | null;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      data-event-id={eventId}
      disabled={!onClick || busy}
      onClick={() => onClick?.()}
      className="flex items-center gap-1.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2.5 text-xs font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {busy ? (
        <Spinner size="sm" className="text-[color:var(--color-text-strong)]" />
      ) : (
        <Icon size={14} strokeWidth={1.9} />
      )}
      {label}
    </button>
  );
}

/**
 * Cifra de contexto: valor y etiqueta en la MISMA línea. El valor va primero porque
 * es lo que se busca; la etiqueta lo acompaña en gris y en cuerpo pequeño.
 */
function GroupStat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <span className="flex items-baseline gap-1.5">
      <span
        className="font-[family-name:var(--font-display)] text-base font-extrabold text-[color:var(--color-text-strong)]"
        style={tone ? { color: tone } : undefined}
      >
        {value}
      </span>
      <span className="text-xs text-[color:var(--color-text-muted)]">{label}</span>
    </span>
  );
}

/**
 * Rejilla de la tabla de miembros, declarada una vez para la cabecera y todas las filas.
 * Sin esto la cabecera y las filas se calculan por separado y dejan de estar en columna.
 */
const MEMBER_GRID = 'md:grid md:grid-cols-[minmax(0,1fr)_120px_140px_140px_24px] md:gap-4';

/**
 * Todo lo que hace falta para pintar la FICHA COMPLETA de un miembro, en un solo objeto.
 *
 * Va junto y no como catorce props sueltas porque es una sola cosa —la ficha del atleta—
 * y porque así la tabla no tiene que saber qué lleva dentro: sólo pasarla al componente
 * que la pinta, que es el mismo que usa el roster.
 */
interface FichaDeMiembro {
  detail: AthleteDetail | null;
  weeks: AthleteWeek[];
  weekCount: WeekRange;
  isDetailLoading: boolean;
  isWeekLoading: boolean;
  detailDict: AthletesDict['detail'];
  sessionHref: (sessionId: string) => string;
  assignPlanHref: (athleteId: string) => string;
  scheduleHref: (athleteId: string) => string;
  reportHref: (athleteId: string) => string;
  invoicesHref: (clientId: string) => string;
  onMessageAthlete: ((athleteId: string) => void) | null;
  isMessageBusy: boolean;
  messageError: boolean;
  onChangeWeekCount: (count: WeekRange) => void;
}

/**
 * Tabla real: cabecera de columnas una vez y una fila por miembro. Pulsar una fila
 * despliega BAJO ella la ficha de esa persona —el mismo gesto y el mismo lenguaje que en
 * el roster—, porque un grupo de 42 personas del que solo se ve nombre y volumen no se
 * puede gestionar: no sabes quién ha dejado de entrenar ni por qué.
 */
function MembersTable({
  members,
  unit,
  now,
  expandedMemberId,
  athleteHref,
  onToggleMember,
  t,
  ficha,
}: {
  members: GroupMember[];
  unit: string;
  now: Date;
  expandedMemberId: string | null;
  athleteHref: (athleteId: string) => string;
  onToggleMember: (memberId: string) => void;
  t: GDict;
  ficha: FichaDeMiembro;
}) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
      <div
        className={cn(
          'hidden border-b border-[color:var(--color-border)] px-4 py-2.5 font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]',
          MEMBER_GRID,
        )}
      >
        <span>{t.col_member}</span>
        <span>{t.col_compliance}</span>
        <span>{t.col_volume}</span>
        <span>{t.col_last}</span>
        <span />
      </div>
      <ul>
        {members.map((m) => {
          const pct = compliancePct(m.completedSessions, m.plannedSessions);
          const expanded = m.id === expandedMemberId;
          return (
            <li
              key={m.id}
              className="group/row relative border-b border-[color:var(--color-border-soft)] last:border-b-0"
            >
              {/*
                El disparador cubre la fila por DEBAJO del contenido en vez de envolverlo,
                igual que en el roster (`athletes-view.tsx`). Envolviéndolo no caben las
                acciones: un botón dentro de otro botón no es HTML válido y el navegador se
                lo inventa. Así la fila se sigue pulsando en cualquier punto y "Escribir" y
                "Programar" son botones de verdad, alcanzables con el tabulador.
              */}
              <div
                className={cn(
                  'relative w-full px-4 py-3 text-left',
                  'flex flex-col gap-2 md:items-center md:gap-4',
                  expanded && 'bg-[color:var(--color-surface-muted)]',
                  MEMBER_GRID,
                )}
              >
                <button
                  type="button"
                  aria-expanded={expanded}
                  aria-label={m.name}
                  data-event-id="athletes.group.select_member"
                  onClick={() => onToggleMember(m.id)}
                  className="absolute inset-0 outline-none hover:bg-[color:var(--color-surface-muted)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[color:var(--color-primary)]"
                />

                <span className="pointer-events-none relative flex min-w-0 items-center gap-3">
                  <AthleteAvatar name={m.name} sport={m.sport} avatarUrl={m.avatarUrl} />
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-bold text-[color:var(--color-text-strong)]">
                      {m.name}
                    </span>
                    <span className="text-2xs text-[color:var(--color-text-muted)]">
                      {roleLabel(m.role, t)} · {t.since} {formatRelative(m.joinedAtUtc, now)}
                    </span>
                  </span>
                </span>

                <span className="pointer-events-none relative flex items-center gap-2">
                  <span
                    className="font-[family-name:var(--font-display)] text-sm font-extrabold tabular-nums"
                    style={{ color: HEALTH_COLOR[complianceLevel(pct)] }}
                  >
                    {pct} %
                  </span>
                  <span className="relative hidden h-1 w-12 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)] md:block">
                    <span
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{
                        width: `${Math.min(100, pct)}%`,
                        background: HEALTH_COLOR[complianceLevel(pct)],
                      }}
                    />
                  </span>
                </span>

                <span className="pointer-events-none relative text-sm font-bold tabular-nums text-[color:var(--color-text-strong)]">
                  {m.weeklyVolume} {unit}
                </span>

                {/* Sin actividad se dice con palabras, no con un guion. */}
                <span className="pointer-events-none relative text-xs text-[color:var(--color-text-muted)]">
                  {m.lastActivityAtUtc ? formatRelative(m.lastActivityAtUtc, now) : t.never}
                </span>

                {/*
                  LAS ACCIONES VIVEN EN LA FILA, EN LAS DOS PANTALLAS. Antes estaban en el
                  pie de la ficha desplegada y aquí no estaban en ninguna parte: para
                  escribirle a alguien del grupo había que desplegarlo. Son las mismas dos
                  de `athletes-view.tsx` —mismo icono, mismo rótulo, mismo destino— porque
                  es la misma persona y el mismo gesto.

                  Sólo para quien ADEMÁS es atleta tuyo: a un miembro externo no se le
                  programa una sesión ni se le abre un hilo desde aquí, y un botón que no
                  puede cumplir lo que ofrece es peor que ninguno.
                */}
                <span className="relative flex shrink-0 items-center justify-end gap-0.5">
                  {m.athleteId && (
                    <span className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover/row:opacity-100 focus-within:opacity-100">
                      {ficha.onMessageAthlete && (
                        <MemberAction
                          label={t.member_message}
                          eventId="athletes.detail.message"
                          icon={<MessageCircle size={16} strokeWidth={2.2} aria-hidden />}
                          disabled={ficha.isMessageBusy}
                          onClick={() => ficha.onMessageAthlete?.(m.athleteId as string)}
                        />
                      )}
                      <MemberAction
                        label={t.member_schedule}
                        eventId="athletes.detail.schedule"
                        icon={<CalendarPlus size={16} strokeWidth={2.2} aria-hidden />}
                        href={ficha.scheduleHref(m.athleteId)}
                      />
                      <MemberAction
                        label={t.view_athlete}
                        eventId="athletes.group.open_athlete"
                        icon={<ChevronRight size={16} strokeWidth={2.2} aria-hidden />}
                        href={athleteHref(m.athleteId)}
                      />
                    </span>
                  )}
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
                <MemberRecord now={now} onClose={() => onToggleMember(m.id)} ficha={ficha} />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * Ficha desplegada de un miembro. LA MISMA que la de un atleta, siempre, para todo el
 * mundo: `AthleteRecord`.
 *
 * ANTES HABÍA DOS. A quien era atleta tuyo se le abría la ficha entera —semana con sus
 * sesiones, temporada, plan y acciones—; a quien no, otra pantalla distinta: siete barras
 * grises de "volumen por día", "carga 7 días", "próxima sesión" y la frase "No entrena
 * contigo". El mismo gesto sobre dos filas de la MISMA tabla contestaba con dos pantallas
 * que no se parecían en nada, así que había que aprenderse las dos y comparar a dos
 * personas era imposible.
 *
 * Ahora la forma no cambia; cambia el CONTENIDO. Lo que un miembro externo no tiene
 * —temporada tuya, plan contratado, cobros— sale como bloque presente que dice qué le
 * falta y por qué (ver `athlete-record-panel.tsx`). Lo que sí tiene —su semana, que el
 * grupo ya conoce— se pide de verdad con `subject: 'member'`.
 *
 * EL GRÁFICO "VOLUMEN POR DÍA" SE FUE Y NO VUELVE: eran los mismos siete días que la
 * rejilla de la semana pinta al lado, sin poder abrir nada, con seis de las siete barras
 * en `--color-surface-muted` (casi invisibles) y con la altura en píxeles inline. La
 * rejilla dice lo mismo, se lee, y cada sesión lleva a su editor.
 */
function MemberRecord({
  now,
  onClose,
  ficha,
}: {
  now: Date;
  onClose: () => void;
  ficha: FichaDeMiembro;
}) {
  // Sólo se espera al detalle de quien PUEDE tenerlo. Para un miembro externo no hay
  // detalle que pedir, así que `detail: null` no es "cargando": es la respuesta.
  if (ficha.isDetailLoading) {
    return (
      <div className="flex min-h-[180px] items-center justify-center border-t border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)]">
        <Spinner size="md" className="text-[color:var(--color-primary)]" />
      </div>
    );
  }

  return (
    <div className="border-t border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] px-4 py-4">
      <AthleteRecord
        detail={ficha.detail}
        weeks={ficha.weeks}
        weekCount={ficha.weekCount}
        isWeekLoading={ficha.isWeekLoading}
        now={now}
        t={ficha.detailDict}
        sessionHref={ficha.sessionHref}
        assignPlanHref={ficha.assignPlanHref}
        reportHref={ficha.reportHref}
        invoicesHref={ficha.invoicesHref}
        onClose={onClose}
        onChangeWeekCount={ficha.onChangeWeekCount}
      />
    </div>
  );
}

function Leaderboard({ rows, unit, t }: { rows: GroupMember[]; unit: string; t: GDict }) {
  return (
    <aside className="h-fit rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 xl:sticky xl:top-6">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <span className="font-mono text-3xs font-bold uppercase tracking-widest text-[color:var(--color-label)]">
          {t.leaderboard_title}
        </span>
        <span className="text-3xs text-[color:var(--color-label)]">{unit}</span>
      </div>
      <ol className="flex flex-col">
        {rows.map((m, i) => (
          <li
            key={m.id}
            className={cn(
              'flex items-center gap-3 rounded-[10px] px-2 py-2',
              i === 0 && 'bg-[color:var(--color-primary-soft)]',
            )}
          >
            <span className="w-4 text-center font-mono text-2xs font-bold text-[color:var(--color-label)]">
              {i + 1}
            </span>
            <Avatar name={m.name} size={28} />
            <span className="min-w-0 flex-1 truncate text-xs font-semibold text-[color:var(--color-text-strong)]">
              {m.name}
            </span>
            <span className="font-[family-name:var(--font-display)] text-sm font-extrabold tabular-nums text-[color:var(--color-text-strong)]">
              {m.weeklyVolume}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-2xs text-[color:var(--color-text-muted)]">{t.leaderboard_hint}</p>
    </aside>
  );
}
