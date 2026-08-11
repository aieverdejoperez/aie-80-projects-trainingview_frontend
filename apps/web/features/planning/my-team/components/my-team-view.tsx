'use client';

// figma-frame: /season/[seasonSlug]/my-team
// my-team-view.tsx — visual PURO de planning/my-team (R015). Recibe MyTeamViewProps;
// NO importa api/ runtime (B8): sólo tipos del contrato.
//
// POR QUÉ VA SEPARADO POR FIGURAS Y NO EN UNA LISTA ÚNICA
//
// Una lista plana obliga a comparar a un atleta con un fisioterapeuta, que no tienen
// nada que comparar. Cada figura se mide por algo distinto y por eso cada sección
// enseña una cosa distinta:
//   · Atleta    → CUMPLIMIENTO contra su plan, última actividad y qué le toca ahora.
//                 Es a lo que se entra a esta pantalla.
//   · Asistente → QUÉ PUEDE TOCAR del plan y a cuánta gente cubre.
//   · Staff     → su FUNCIÓN. "Staff" a secas no dice a quién llamar.
//   · Pendiente → cuándo se envió y cuándo CADUCA, que es lo único que se puede
//                 gestionar de una invitación.
//
// COLOR: el único color de dato es el del deporte (la baldosa) y el rojo del
// cumplimiento bajo. Un roster no es un semáforo: si cada fila lleva su píldora de
// color, la que de verdad pide atención deja de verse. El panel desplegable NO añade
// ni un color más, por la misma razón: son cuatro clases de tarea, y cuatro colores
// convertirían el desplegable en el semáforo que la lista evita ser.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ SE DESPLIEGA, QUÉ HAY DENTRO Y POR QUÉ ESE CONTENIDO Y NO OTRO
// ─────────────────────────────────────────────────────────────────────────────
//
// El problema que resuelve: la lista contaba CÓMO VA cada uno (cumplimiento, última
// actividad, próxima sesión) y no contestaba «¿y qué hay que hacer con esta persona?».
// Para averiguarlo había que salir al calendario y volver, por cada miembro.
//
// DOS NIVELES, y son dos preguntas distintas:
//
//  1. LA SECCIÓN se pliega (Atletas / Asistentes / Staff / Pendientes). Abierta por
//     defecto: el roster es a lo que se entra, esconderlo de entrada sería esconder la
//     pantalla. Plegar es para cuando ya sabes que ese grupo no es el tuyo hoy. En la
//     cabecera va cuánta gente hay y CUÁNTA TIENE TRABAJO PENDIENTE, que es lo que
//     dice si merece la pena abrirla.
//  2. LA PERSONA se despliega y enseña LO QUE LE TOCA EN ESTA TEMPORADA. Cerrada por
//     defecto: es el detalle, no el titular. El disparador es el NOMBRE (con su galón),
//     y no la tarjeta entera, porque la tarjeta ya contiene enlaces y botones y un
//     control dentro de otro control no es pulsable ni con teclado ni con lector.
//
// QUÉ ENTRA EN EL PANEL: sólo las cuatro clases de `TeamTaskKind`, que son las cuatro
// que HOY tienen quien las escriba. La lista de lo descartado —y por qué— está en el
// contrato, junto a la definición; aquí no se recalcula ninguna: el view PINTA tareas,
// no las deduce. Deducirlas aquí es como se acaba enseñando un número de una ventana de
// 28 días bajo el título de una temporada.
//
// Y CADA TAREA DICE SOBRE QUÉ. Una tarea de ámbito `team` lleva su etiqueta «Todo el
// equipo» porque no es de esta temporada — hoy le pasa a «sólo puede leer el plan»,
// que sale de un permiso que todavía no tiene ámbito. Callarlo sería volver a decir
// «en esta temporada» de algo que vale para todas: exactamente el error que R014 pagó.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { AutoSkeleton, Button, Card, CardBody, Icon, Pill, SportTile, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import Link from 'next/link';
import { useState } from 'react';
import { daysUntil, formatDayMonth, formatMonthYear, formatRelative } from '../../roster-dates';
import type {
  TeamAssistant,
  TeamAthlete,
  TeamMember,
  TeamSeasonRef,
  TeamStaff,
  TeamTask,
} from '../api/contracts/my-team.contract';
import type { MyTeamViewProps } from './my-team-view-props';

type Dict = (typeof PLANNING_DICTIONARIES)['es']['my_team'];

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

/** Plantilla singular o plural según `count`. "1 pendientes" se leía mal. */
function plural(count: number, one: string, other: string): string {
  return interpolate(count === 1 ? one : other, { count });
}

/** Por debajo de aquí el cumplimiento deja de ser ruido y es un problema real. */
const COMPLIANCE_ALERT = 0.6;
/** Días de invitación que quedan a partir de los cuales conviene reenviarla. */
const EXPIRY_WARNING_DAYS = 3;

/** id del panel de una persona, para que su disparador lo pueda declarar. */
function panelId(memberId: string): string {
  return `team-work-${memberId}`;
}

export function MyTeamView({
  members,
  teamName,
  season,
  loading,
  error,
  now,
  messagesHref,
  calendarHref,
  pendingId,
  expandedIds,
  onToggleMember,
  onRetry,
  onInvite,
  onResendInvite,
  onOpenPermissions,
  onRemove,
}: MyTeamViewProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_team;

  /** Lo que baja igual a las cuatro figuras. Agrupado para no repetir ocho props. */
  const work = { season, t, now, calendarHref, onResendInvite, onOpenPermissions };

  const activeMembers = members.filter((m) => m.status === 'active');
  const athletes = activeMembers.filter((m): m is TeamAthlete => m.role === 'athlete');
  const assistants = activeMembers.filter((m): m is TeamAssistant => m.role === 'assistant_coach');
  const staff = activeMembers.filter((m): m is TeamStaff => m.role === 'staff');
  const pending = members.filter((m) => m.status === 'invited');

  const summary = [
    athletes.length > 0
      ? plural(athletes.length, t.summary_athletes_one, t.summary_athletes)
      : null,
    assistants.length + staff.length > 0
      ? interpolate(t.summary_technical, { count: assistants.length + staff.length })
      : null,
    pending.length > 0 ? plural(pending.length, t.summary_pending_one, t.summary_pending) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div
      data-page-id="PAGE-R015-MyTeam"
      data-figma-frame="R015"
      className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <Text
              as="span"
              family="mono"
              size="xs"
              weight="semibold"
              tone="faint"
              className="uppercase tracking-widest"
            >
              {t.eyebrow}
            </Text>
            <Pill tone="primary" variant="solid">
              R015
            </Pill>
          </div>
          <Text as="h2" family="display" size="3xl" weight="semibold" tone="strong">
            {teamName ?? t.title_default}
          </Text>
          {/* El recuento real sustituye a la frase de manual en cuanto hay equipo. */}
          <Text as="p" size="sm" tone="muted">
            {summary || t.subtitle}
          </Text>
        </div>
        <Button eventId="planning.team.invite" size="sm" onClick={onInvite}>
          {t.invite}
        </Button>
      </header>

      {loading ? (
        <AutoSkeleton variant="list" items={4} />
      ) : error ? (
        <ErrorState message={t.error} retryLabel={t.retry} onRetry={onRetry} />
      ) : members.length === 0 ? (
        <EmptyHint>{t.empty}</EmptyHint>
      ) : (
        <div className="flex flex-col gap-7">
          {athletes.length > 0 && (
            <Section title={t.section_athletes} people={athletes} t={t}>
              <ul className="flex flex-col gap-3">
                {athletes.map((athlete) => (
                  <li key={athlete.id}>
                    <AthleteCard
                      athlete={athlete}
                      work={work}
                      messagesHref={messagesHref}
                      busy={pendingId === athlete.id}
                      expanded={expandedIds.has(athlete.id)}
                      onToggle={onToggleMember}
                      onRemove={onRemove}
                    />
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {assistants.length > 0 && (
            <Section title={t.section_assistants} people={assistants} t={t}>
              <ul className="flex flex-col gap-2">
                {assistants.map((assistant) => (
                  <li key={assistant.id}>
                    <AssistantRow
                      assistant={assistant}
                      work={work}
                      messagesHref={messagesHref}
                      busy={pendingId === assistant.id}
                      expanded={expandedIds.has(assistant.id)}
                      onToggle={onToggleMember}
                      onOpenPermissions={onOpenPermissions}
                      onRemove={onRemove}
                    />
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {staff.length > 0 && (
            <Section title={t.section_staff} people={staff} t={t}>
              <ul className="flex flex-col gap-2">
                {staff.map((person) => (
                  <li key={person.id}>
                    <StaffRow
                      person={person}
                      work={work}
                      messagesHref={messagesHref}
                      busy={pendingId === person.id}
                      expanded={expandedIds.has(person.id)}
                      onToggle={onToggleMember}
                      onRemove={onRemove}
                    />
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {pending.length > 0 && (
            <Section title={t.section_pending} people={pending} t={t}>
              <ul className="flex flex-col gap-2">
                {pending.map((member) => (
                  <li key={member.id}>
                    <PendingRow
                      member={member}
                      work={work}
                      busy={pendingId === member.id}
                      expanded={expandedIds.has(member.id)}
                      onToggle={onToggleMember}
                      onCancel={onRemove}
                    />
                  </li>
                ))}
              </ul>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Atleta ──────────────────────────────────────────────────────────────────

function AthleteCard({
  athlete,
  work,
  messagesHref,
  busy,
  expanded,
  onToggle,
  onRemove,
}: {
  athlete: TeamAthlete;
  work: WorkContext;
  messagesHref: string;
  busy: boolean;
  expanded: boolean;
  onToggle: (memberId: string) => void;
  onRemove: (memberId: string) => void;
}) {
  const { t, now, calendarHref } = work;
  const next = athlete.nextSession;

  return (
    <Card padding="none">
      <CardBody className="gap-3.5 px-5 py-4">
        <div className="flex items-start gap-4">
          <Avatar name={athlete.name} avatarUrl={athlete.avatarUrl ?? undefined} size={44} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <MemberToggle
                member={athlete}
                t={t}
                expanded={expanded}
                onToggle={onToggle}
                nameSize="sm"
              />
              <SportRow sports={athlete.sports} labels={athlete.sportLabels} />
            </div>
            <ComplianceBar compliance={athlete.compliance} t={t} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[color:var(--color-border-soft)] pt-3">
          <Text as="span" size="xs" tone="muted">
            {athlete.lastActivityAtUtc
              ? interpolate(t.last_activity, {
                  when: formatRelative(athlete.lastActivityAtUtc, now),
                })
              : t.never_active}
          </Text>
          {/* Qué le toca ahora. Sin esto el roster dice cómo ha ido pero no qué viene,
              que es la mitad de la pregunta que trae aquí a un entrenador. */}
          {next ? (
            <span className="flex min-w-0 items-center gap-1.5">
              <SportTile sport={next.sport} size={16} />
              <Text as="span" size="xs" weight="semibold" tone="strong" truncate>
                {interpolate(t.next_session, { title: next.title })}
              </Text>
              <Text as="span" size="xs" tone="faint">
                {formatDayMonth(next.startAtUtc, now)}
              </Text>
            </span>
          ) : (
            <Text as="span" size="xs" tone="faint">
              {t.no_next_session}
            </Text>
          )}
          {athlete.joinedAtUtc && (
            <Text as="span" size="xs" tone="faint" className="ml-auto">
              {interpolate(t.joined, { date: formatMonthYear(athlete.joinedAtUtc) })}
            </Text>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            eventId="planning.team.message"
            variant="secondary"
            size="sm"
            asChild
            eventProps={{ memberId: athlete.id }}
          >
            <Link href={messagesHref}>
              <Icon name="message" size={14} aria-hidden />
              {t.action_message}
            </Link>
          </Button>
          <Button
            eventId="planning.team.calendar"
            variant="secondary"
            size="sm"
            asChild
            eventProps={{ memberId: athlete.id }}
          >
            <Link href={calendarHref}>
              <Icon name="calendar" size={14} aria-hidden />
              {t.action_calendar}
            </Link>
          </Button>
          <Button
            eventId="planning.team.remove.open"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onRemove(athlete.id)}
          >
            {t.action_remove}
          </Button>
        </div>

        {expanded && <WorkPanel member={athlete} work={work} busy={busy} />}
      </CardBody>
    </Card>
  );
}

/**
 * Cumplimiento contra el plan: barra + fracción + porcentaje.
 *
 * El color sólo aparece cuando hay problema (por debajo del 60 %). Si cada barra
 * llevara su color de estado, la que de verdad pide atención sería una más; en gris
 * salvo cuando falla, se ve desde el otro lado de la pantalla.
 */
function ComplianceBar({ compliance, t }: { compliance?: TeamAthlete['compliance']; t: Dict }) {
  if (!compliance || compliance.planned === 0) {
    return (
      <Text as="p" size="xs" tone="faint">
        {t.compliance_none}
      </Text>
    );
  }
  const ratio = Math.min(1, compliance.completed / compliance.planned);
  const alert = ratio < COMPLIANCE_ALERT;
  const percent = Math.round(ratio * 100);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline gap-x-2">
        <Text
          as="span"
          size="xs"
          weight="semibold"
          tone="faint"
          className="uppercase tracking-wide"
        >
          {t.compliance_label}
        </Text>
        <Text as="span" size="xs" weight="semibold" tone={alert ? 'danger' : 'strong'}>
          {interpolate(t.compliance_value, {
            done: compliance.completed,
            planned: compliance.planned,
          })}
        </Text>
        <Text as="span" size="xs" tone={alert ? 'danger' : 'muted'} className="tabular-nums">
          {percent}%
        </Text>
      </div>
      <div
        role="img"
        aria-label={`${percent}%`}
        className="h-1.5 w-full max-w-[280px] overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]"
      >
        <span
          className={cn(
            'block h-full rounded-full',
            alert ? 'bg-[color:var(--color-danger)]' : 'bg-[color:var(--color-text-strong)]',
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

// ─── Coach asistente ─────────────────────────────────────────────────────────

function AssistantRow({
  assistant,
  work,
  messagesHref,
  busy,
  expanded,
  onToggle,
  onOpenPermissions,
  onRemove,
}: {
  assistant: TeamAssistant;
  work: WorkContext;
  messagesHref: string;
  busy: boolean;
  expanded: boolean;
  onToggle: (memberId: string) => void;
  onOpenPermissions: (memberId: string) => void;
  onRemove: (memberId: string) => void;
}) {
  const { t, now } = work;
  const meta = [
    assistant.coveredAthleteCount === null
      ? t.covers_all
      : plural(assistant.coveredAthleteCount, t.covers_one, t.covers),
    assistant.joinedAtUtc
      ? interpolate(t.joined, { date: formatMonthYear(assistant.joinedAtUtc) })
      : null,
    assistant.lastActivityAtUtc
      ? interpolate(t.last_activity, { when: formatRelative(assistant.lastActivityAtUtc, now) })
      : null,
  ].filter(Boolean) as string[];

  return (
    <Card padding="none">
      <CardBody className="gap-3 px-4 py-3">
        <div className="flex flex-row flex-wrap items-center gap-x-4 gap-y-2">
          <Avatar name={assistant.name} avatarUrl={assistant.avatarUrl ?? undefined} size={38} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <MemberToggle
                member={assistant}
                t={t}
                expanded={expanded}
                onToggle={onToggle}
                nameSize="sm"
              />
              {/* Lo que define a un asistente es qué puede TOCAR. Va pegado al nombre y
                no perdido entre los metadatos. */}
              <span className="inline-flex items-center gap-1 rounded-[var(--radius-sm)] bg-[color:var(--color-surface-inset)] px-2 py-0.5">
                <Icon
                  name={assistant.permission === 'edit' ? 'session' : 'privacy'}
                  size={12}
                  aria-hidden
                />
                <Text as="span" size="xs" weight="semibold" tone="strong">
                  {assistant.permission === 'edit' ? t.permission_edit : t.permission_view}
                </Text>
              </span>
              <SportRow sports={assistant.sports} labels={assistant.sportLabels} compact />
            </div>
            <Text as="p" size="xs" tone="muted" className="mt-1">
              {meta.join(' · ')}
            </Text>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              eventId="planning.team.message"
              variant="secondary"
              size="sm"
              asChild
              eventProps={{ memberId: assistant.id }}
            >
              <Link href={messagesHref}>{t.action_message}</Link>
            </Button>
            <Button
              eventId="planning.team.permissions.open"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => onOpenPermissions(assistant.id)}
            >
              {t.action_permissions}
            </Button>
            <Button
              eventId="planning.team.remove.open"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => onRemove(assistant.id)}
            >
              {t.action_remove}
            </Button>
          </div>
        </div>

        {expanded && <WorkPanel member={assistant} work={work} busy={busy} />}
      </CardBody>
    </Card>
  );
}

// ─── Staff ───────────────────────────────────────────────────────────────────

function StaffRow({
  person,
  work,
  messagesHref,
  busy,
  expanded,
  onToggle,
  onRemove,
}: {
  person: TeamStaff;
  work: WorkContext;
  messagesHref: string;
  busy: boolean;
  expanded: boolean;
  onToggle: (memberId: string) => void;
  onRemove: (memberId: string) => void;
}) {
  const { t } = work;
  const meta = [
    person.specialty ?? t.role_staff,
    person.joinedAtUtc
      ? interpolate(t.joined, { date: formatMonthYear(person.joinedAtUtc) })
      : null,
  ].filter(Boolean) as string[];

  return (
    <Card padding="none">
      <CardBody className="gap-3 px-4 py-3">
        <div className="flex flex-row flex-wrap items-center gap-x-4 gap-y-2">
          <Avatar name={person.name} avatarUrl={person.avatarUrl ?? undefined} size={38} />
          <div className="min-w-0 flex-1">
            <MemberToggle
              member={person}
              t={t}
              expanded={expanded}
              onToggle={onToggle}
              nameSize="sm"
            />
            <Text as="p" size="xs" tone="muted" className="mt-0.5">
              {meta.join(' · ')}
            </Text>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              eventId="planning.team.message"
              variant="secondary"
              size="sm"
              asChild
              eventProps={{ memberId: person.id }}
            >
              <Link href={messagesHref}>{t.action_message}</Link>
            </Button>
            <Button
              eventId="planning.team.remove.open"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => onRemove(person.id)}
            >
              {t.action_remove}
            </Button>
          </div>
        </div>

        {expanded && <WorkPanel member={person} work={work} busy={busy} />}
      </CardBody>
    </Card>
  );
}

// ─── Invitación pendiente ────────────────────────────────────────────────────

function PendingRow({
  member,
  work,
  busy,
  expanded,
  onToggle,
  onCancel,
}: {
  member: TeamMember;
  work: WorkContext;
  busy: boolean;
  expanded: boolean;
  onToggle: (memberId: string) => void;
  onCancel: (memberId: string) => void;
}) {
  const { t, now, onResendInvite } = work;
  const roleLabel =
    member.role === 'athlete'
      ? t.role_athlete
      : member.role === 'assistant_coach'
        ? t.role_assistant_coach
        : (member.specialty ?? t.role_staff);

  const days = daysUntil(member.expiresAtUtc, now);
  const expiry =
    days === null
      ? null
      : days < 0
        ? { label: t.expired, urgent: true }
        : days === 0
          ? { label: t.expires_today, urgent: true }
          : { label: interpolate(t.expires_in, { days }), urgent: days <= EXPIRY_WARNING_DAYS };

  return (
    <Card padding="none">
      <CardBody className="gap-3 px-4 py-3">
        <div className="flex flex-row flex-wrap items-center gap-x-4 gap-y-2">
          <Avatar name={member.name} avatarUrl={member.avatarUrl ?? undefined} size={34} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <MemberToggle
                member={member}
                t={t}
                expanded={expanded}
                onToggle={onToggle}
                nameSize="sm"
              />
              {member.email && (
                <Text as="span" size="xs" tone="faint" truncate>
                  {member.email}
                </Text>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <Text as="span" size="xs" tone="muted">
                {roleLabel}
              </Text>
              <Text as="span" size="xs" tone="muted">
                {interpolate(t.invited_on, { date: formatDayMonth(member.invitedAtUtc, now) })}
              </Text>
              {expiry && (
                <Text
                  as="span"
                  size="xs"
                  weight={expiry.urgent ? 'semibold' : 'regular'}
                  tone={expiry.urgent ? 'danger' : 'muted'}
                >
                  {expiry.label}
                </Text>
              )}
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button
              eventId="planning.team.invite.resend"
              variant="secondary"
              size="sm"
              loading={busy}
              onClick={() => onResendInvite(member.id)}
            >
              {t.action_resend}
            </Button>
            <Button
              eventId="planning.team.remove.open"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => onCancel(member.id)}
            >
              {t.action_cancel}
            </Button>
          </div>
        </div>

        {expanded && <WorkPanel member={member} work={work} busy={busy} />}
      </CardBody>
    </Card>
  );
}

// ─── El trabajo pendiente ────────────────────────────────────────────────────

/** Lo que las cuatro figuras necesitan para pintar su panel. Baja como un solo objeto. */
interface WorkContext {
  season: TeamSeasonRef | null;
  t: Dict;
  now: Date;
  calendarHref: string;
  onResendInvite: (memberId: string) => void;
  onOpenPermissions: (memberId: string) => void;
}

/**
 * El disparador del panel: chevrón + NOMBRE + cuántas cosas le quedan.
 *
 * El nombre es el disparador —y no un icono suelto al final de la fila— porque el
 * nombre es lo que ya se está mirando y lo que se señala al hablar de una persona. La
 * tarjeta entera no puede serlo: dentro hay enlaces y botones, y anidar controles rompe
 * el tabulador y deja al lector de pantalla anunciando dos cosas a la vez.
 *
 * El galón de la derecha es lo que hace que el desplegable sirva de algo sin abrirlo:
 * sin él habría que abrir a los siete para saber a quién hay que mirar.
 */
function MemberToggle({
  member,
  t,
  expanded,
  onToggle,
  nameSize = 'sm',
}: {
  member: TeamMember;
  t: Dict;
  expanded: boolean;
  onToggle: (memberId: string) => void;
  nameSize?: 'sm' | 'xs';
}) {
  const count = member.tasks.length;
  return (
    <Button
      eventId="planning.team.member.toggle"
      variant="ghost"
      size="sm"
      aria-expanded={expanded}
      aria-controls={panelId(member.id)}
      eventProps={{ memberId: member.id }}
      onClick={() => onToggle(member.id)}
      className="h-auto w-fit min-w-0 max-w-full gap-1.5 p-0 normal-case"
    >
      <Icon name={expanded ? 'chevron-down' : 'chevron-right'} size={14} aria-hidden />
      <Text as="span" size={nameSize} weight="semibold" tone="strong" truncate>
        {member.name}
      </Text>
      {count > 0 ? (
        <span className="inline-flex items-center rounded-[var(--radius-sm)] bg-[color:var(--color-surface-inset)] px-1.5 py-0.5">
          <Text as="span" size="xs" weight="semibold" tone="strong" className="tabular-nums">
            {plural(count, t.work.pending_one, t.work.pending)}
          </Text>
        </span>
      ) : (
        <Text as="span" size="xs" tone="faint">
          {t.work.up_to_date}
        </Text>
      )}
    </Button>
  );
}

/**
 * LO QUE LE TOCA EN ESTA TEMPORADA.
 *
 * El título nombra la temporada por su nombre REAL, el que vino con la respuesta. Sin
 * temporada resuelta no dice "esta temporada" —diría de qué no tiene ni idea—: dice "lo
 * que le toca ahora" y sólo puede enseñar tareas que no sean de temporada.
 *
 * Una lista vacía se dice con todas las letras. Un panel que se abre y no enseña nada
 * parece roto; "nada pendiente" es una respuesta, y de las buenas.
 */
function WorkPanel({
  member,
  work,
  busy,
}: {
  member: TeamMember;
  work: WorkContext;
  busy: boolean;
}) {
  const { season, t } = work;
  const tasks = member.tasks;

  return (
    <div
      id={panelId(member.id)}
      className="flex flex-col gap-2 border-t border-[color:var(--color-border-soft)] pt-3"
    >
      <Text as="h4" size="xs" weight="semibold" tone="faint" className="uppercase tracking-wide">
        {season ? interpolate(t.work.title, { season: season.name }) : t.work.title_no_season}
      </Text>
      {tasks.length === 0 ? (
        <Text as="p" size="xs" tone="muted">
          {t.work.none}
        </Text>
      ) : (
        <ul className="flex flex-col gap-2">
          {tasks.map((task) => (
            <li key={task.id}>
              <TaskRow task={task} member={member} work={work} busy={busy} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Icono por CLASE de tarea, del set que ya usa la pantalla. Ni uno nuevo ni de color. */
const TASK_ICON = {
  accept_invite: 'mail',
  complete_sessions: 'calendar-check',
  needs_plan: 'calendar',
  needs_plan_access: 'privacy',
} as const;

function TaskRow({
  task,
  member,
  work,
  busy,
}: {
  task: TeamTask;
  member: TeamMember;
  work: WorkContext;
  busy: boolean;
}) {
  const { t, now, calendarHref, onOpenPermissions } = work;
  const w = t.work;

  const label =
    task.kind === 'complete_sessions'
      ? plural(task.count ?? 0, w.complete_sessions_one, w.complete_sessions)
      : task.kind === 'accept_invite'
        ? w.accept_invite
        : task.kind === 'needs_plan'
          ? w.needs_plan
          : w.needs_plan_access;

  const hint =
    task.kind === 'complete_sessions'
      ? w.complete_sessions_hint
      : task.kind === 'accept_invite'
        ? w.accept_invite_hint
        : task.kind === 'needs_plan'
          ? w.needs_plan_hint
          : w.needs_plan_access_hint;

  // Cuándo deja de servir. Sólo `accept_invite` lo trae, y es la única línea del panel
  // que se pone en rojo: es lo único que caduca de verdad.
  const days = daysUntil(task.dueAtUtc ?? undefined, now);
  const due =
    days === null
      ? null
      : days < 0
        ? { label: t.expired, urgent: true }
        : days === 0
          ? { label: t.expires_today, urgent: true }
          : { label: interpolate(t.expires_in, { days }), urgent: days <= EXPIRY_WARNING_DAYS };

  return (
    <div className="flex flex-wrap items-start gap-x-3 gap-y-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-surface-inset)] px-3 py-2">
      <Icon name={TASK_ICON[task.kind]} size={14} aria-hidden className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <Text as="span" size="xs" weight="semibold" tone="strong">
            {label}
          </Text>
          {/* Una tarea que NO es de esta temporada lo dice. Es lo que impide leer un
              permiso sin ámbito como si fuera de la temporada que estás mirando. */}
          {task.scope.kind === 'team' && (
            <Text as="span" size="xs" tone="faint" className="uppercase tracking-wide">
              {t.work.scope_team}
            </Text>
          )}
          {due && (
            <Text
              as="span"
              size="xs"
              weight={due.urgent ? 'semibold' : 'regular'}
              tone={due.urgent ? 'danger' : 'muted'}
            >
              {due.label}
            </Text>
          )}
        </div>
        <Text as="p" size="xs" tone="muted">
          {hint}
        </Text>
      </div>

      {/* La acción de `accept_invite` NO se repite aquí: "Reenviar" ya está en la misma
          tarjeta, dos líneas más arriba, y un segundo botón idéntico sólo obliga a
          decidir cuál de los dos es el bueno. */}
      {(task.kind === 'complete_sessions' || task.kind === 'needs_plan') && (
        <Button
          eventId="planning.team.calendar"
          variant="secondary"
          size="sm"
          asChild
          eventProps={{ memberId: member.id }}
        >
          <Link href={calendarHref}>{t.action_calendar}</Link>
        </Button>
      )}
      {task.kind === 'needs_plan_access' && (
        <Button
          eventId="planning.team.permissions.open"
          variant="secondary"
          size="sm"
          disabled={busy}
          onClick={() => onOpenPermissions(member.id)}
        >
          {t.action_permissions}
        </Button>
      )}
    </div>
  );
}

// ─── Piezas compartidas ──────────────────────────────────────────────────────

/**
 * Sección plegable. ABIERTA de entrada: el roster es a lo que se entra y arrancar con
 * todo cerrado sería esconder la pantalla detrás de cuatro clics.
 *
 * En la cabecera, además de cuánta gente hay, CUÁNTA TIENE TRABAJO PENDIENTE. Es lo que
 * permite plegar lo que hoy no toca sin perder de vista que ahí dentro quedaba algo.
 */
function Section({
  title,
  people,
  t,
  children,
}: {
  title: string;
  people: readonly TeamMember[];
  t: Dict;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(true);
  const withWork = people.filter((person) => person.tasks.length > 0).length;

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Button
          eventId="planning.team.section.toggle"
          variant="ghost"
          size="sm"
          aria-expanded={open}
          onClick={() => setOpen((value) => !value)}
          className="h-auto w-fit gap-2 p-0 normal-case"
        >
          <Icon name={open ? 'chevron-down' : 'chevron-right'} size={14} aria-hidden />
          <Text as="h3" size="sm" weight="semibold" tone="strong">
            {title}
          </Text>
          <Text as="span" size="xs" weight="semibold" tone="faint" className="tabular-nums">
            {people.length}
          </Text>
        </Button>
        {withWork > 0 && (
          <Text as="span" size="xs" tone="muted">
            {plural(withWork, t.work.section_pending_one, t.work.section_pending)}
          </Text>
        )}
      </div>
      {open && children}
    </section>
  );
}

/** Baldosas del catálogo + nombres YA traducidos. El `code` no se enseña nunca. */
function SportRow({
  sports,
  labels,
  compact,
}: {
  sports: string[];
  labels: string[];
  compact?: boolean;
}) {
  if (sports.length === 0) return null;
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      {sports.map((sport, i) => (
        <SportTile key={sport} sport={sport} size={compact ? 16 : 20} label={labels[i] ?? sport} />
      ))}
      <Text as="span" size="xs" weight="medium" tone="muted" truncate>
        {labels.join(' · ')}
      </Text>
    </span>
  );
}

function Avatar({
  name,
  avatarUrl,
  size = 40,
  className,
}: {
  name: string;
  avatarUrl?: string;
  size?: number;
  className?: string;
}) {
  const [broken, setBroken] = useState(false);
  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join('');
  return (
    <span
      style={{ width: size, height: size }}
      className={cn(
        'flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]',
        className,
      )}
    >
      {avatarUrl && !broken ? (
        // Un avatar que no carga (CDN caída, foto borrada) dejaba un círculo gris
        // VACÍO: peor que no tener foto, porque la fila pierde la única marca que
        // distingue a una persona de otra de un vistazo. Al fallar, iniciales.
        // eslint-disable-next-line @next/next/no-img-element -- avatar remoto de CDN, sin optimizar
        <img
          src={avatarUrl}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setBroken(true)}
        />
      ) : (
        <Text as="span" size="xs" weight="semibold" tone="strong">
          {initials}
        </Text>
      )}
    </span>
  );
}

function EmptyHint({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-[var(--radius-xl)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center">
      <Text as="p" size="sm" tone="muted">
        {children}
      </Text>
    </div>
  );
}

/**
 * Un error de carga es un ESTADO, no una excepción: la pantalla sigue en pie y ofrece
 * la única salida útil, reintentar (CLAUDE.md §3 — un 500 no debe tumbar la pantalla).
 */
function ErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-[var(--radius-xl)] border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center">
      <Text as="p" size="sm" tone="muted">
        {message}
      </Text>
      <Button eventId="planning.team.retry" variant="secondary" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}
