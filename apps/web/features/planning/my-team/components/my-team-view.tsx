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
//     dice si merece la pena abrirla. Se pulsa LA CABECERA ENTERA, no el chevrón.
//  2. LA PERSONA se despliega y enseña LO QUE LE TOCA y LO QUE HA HECHO. Cerrada por
//     defecto: es el detalle, no el titular.
//
// ─────────────────────────────────────────────────────────────────────────────
// DÓNDE SE PULSA, Y POR QUÉ NO ES UN BOTÓN ALREDEDOR DE LA TARJETA
// ─────────────────────────────────────────────────────────────────────────────
//
// El disparador era el NOMBRE. Sobre el papel se defendía —el nombre es lo que se mira—
// y en la pantalla no funcionaba: es un texto de 14 px dentro de una tarjeta de 90, hay
// que acertarle, y nada dice que ahí se pueda pulsar. Quien no lo sabía no lo
// descubría. Ahora el área pulsable es LA TARJETA ENTERA.
//
// Y no se hace envolviendo la tarjeta en un botón: dentro hay enlaces («Mensaje»,
// «Ver calendario») y botones («Permisos», «Quitar»), y un control dentro de otro no es
// HTML válido — el navegador se inventa el árbol, el tabulador se salta la mitad y el
// lector de pantalla anuncia dos cosas a la vez. El patrón de la casa
// (`features/athletes/components/athletes-view.tsx`) es el que se copia aquí: el
// disparador va en `absolute inset-0` POR DEBAJO, el contenido informativo por encima
// con `pointer-events-none` —deja pasar el clic— y los controles de verdad por encima y
// SIN esa clase, que es lo que hace que sigan siendo botones alcanzables con el
// tabulador. El disparador lleva `aria-expanded`, `aria-controls` y una etiqueta que
// dice el nombre Y cuánto le queda, porque el chevrón y el galón son visuales y quien
// escucha la pantalla también tiene derecho a saber si merece la pena abrir.
//
// El área pulsable llega hasta donde llega LA CABECERA de la tarjeta, no hasta el final
// del panel desplegado: si cubriera el panel, leer una fila del registro lo cerraría.
//
// QUÉ ENTRA EN EL PANEL: las cuatro clases de `TeamTaskKind` —las cuatro que HOY tienen
// quien las escriba— y EL REGISTRO de lo que esa persona ha hecho. La lista de lo
// descartado —y por qué— está en el contrato, junto a la definición; aquí no se
// recalcula ninguna: el view PINTA tareas, no las deduce. Deducirlas aquí es como se
// acaba enseñando un número de una ventana de 28 días bajo el título de una temporada.
//
// Y EL REGISTRO VACÍO NO DICE «no ha hecho nada». Hoy ninguna sesión, versión de plan ni
// métrica guarda quién la tocó (ver `member-activity.contract.ts`): lo que falta es el
// REGISTRO, y así se rotula. La única excepción es quien no ha aceptado la invitación,
// donde sí hay productor —su propio `status`— y entonces se puede afirmar que aún no ha
// entrado.
//
// Y CADA TAREA DICE SOBRE QUÉ. Una tarea de ámbito `team` lleva su etiqueta «Todo el
// equipo» porque no es de esta temporada — hoy le pasa a «sólo puede leer el plan»,
// que sale de un permiso que todavía no tiene ámbito. Callarlo sería volver a decir
// «en esta temporada» de algo que vale para todas: exactamente el error que R014 pagó.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { CabeceraPanel } from '@/shared/ui';
import { AutoSkeleton, Button, Card, CardBody, Icon, SportTile, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import Link from 'next/link';
import { useState } from 'react';
import { daysUntil, formatDayMonth, formatMonthYear, formatRelative } from '../../roster-dates';
import type { TeamMemberAction, TeamMemberChange } from '../api/contracts/member-activity.contract';
import type {
  TeamAssistant,
  TeamAthlete,
  TeamMember,
  TeamSeasonRef,
  TeamStaff,
  TeamTask,
} from '../api/contracts/my-team.contract';
import type { MemberActivity, MyTeamViewProps } from './my-team-view-props';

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
  activityByMember,
  onToggleMember,
  onRetryActivity,
  onRetry,
  onInvite,
  onResendInvite,
  reenvio,
  onOpenPermissions,
  onRemove,
}: MyTeamViewProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_team;

  /** Lo que baja igual a las cuatro figuras. Agrupado para no repetir ocho props. */
  const work = {
    season,
    t,
    now,
    calendarHref,
    activityByMember,
    onResendInvite,
    reenvio,
    onOpenPermissions,
    onRetryActivity,
  };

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
      ? interpolate(t.summary_technical, {
          count: assistants.length + staff.length,
        })
      : null,
    pending.length > 0 ? plural(pending.length, t.summary_pending_one, t.summary_pending) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <div data-page-id="PAGE-R015-MyTeam" data-figma-frame="R015" className="flex flex-col gap-6">
      {/* Los recuentos van como CIFRAS y no como una linea gris de 11 px: «2 atletas ·
          3 en el cuerpo tecnico · 2 invitaciones pendientes» era texto que nadie lee. Y la
          tesela lima con el icono `team` es lo que distingue este lado del de coaches sin
          tener que leer nada — que era el problema de fondo de esta pantalla. */}
      <CabeceraPanel
        icono="team"
        titulo={teamName ?? t.title_default}
        direccion={t.panel_direction}
        tono="primario"
        cifras={[
          {
            valor: athletes.length,
            rotulo: t.count_athlete,
            rotuloPlural: t.count_athlete_plural,
          },
          {
            valor: assistants.length + staff.length,
            rotulo: t.count_technical_label,
            rotuloPlural: t.count_technical_label,
          },
          {
            valor: pending.length,
            rotulo: t.count_pending_label,
            rotuloPlural: t.count_pending_label_plural,
          },
        ]}
        accion={
          <Button eventId="planning.team.invite" size="sm" onClick={onInvite}>
            {t.invite}
          </Button>
        }
      />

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
    <ExpandableCard
      member={athlete}
      work={work}
      busy={busy}
      expanded={expanded}
      onToggle={onToggle}
    >
      <div className="pointer-events-none relative flex items-start gap-4">
        <Avatar name={athlete.name} avatarUrl={athlete.avatarUrl ?? undefined} size={44} />
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <MemberHeadline member={athlete} t={t} expanded={expanded} />
            <SportRow sports={athlete.sports} labels={athlete.sportLabels} />
          </div>
          <ComplianceBar compliance={athlete.compliance} t={t} />
        </div>
      </div>

      <div className="pointer-events-none relative flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[color:var(--color-border-soft)] pt-3">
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
            {interpolate(t.joined, {
              date: formatMonthYear(athlete.joinedAtUtc),
            })}
          </Text>
        )}
      </div>

      {/* SIN `pointer-events-none`: estos son controles de verdad y tienen que seguir
          siéndolo. Es lo que distingue este patrón de envolver la tarjeta en un botón. */}
      <div className="relative flex flex-wrap justify-end gap-2">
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
    </ExpandableCard>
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
      ? interpolate(t.last_activity, {
          when: formatRelative(assistant.lastActivityAtUtc, now),
        })
      : null,
  ].filter(Boolean) as string[];

  return (
    <ExpandableCard
      member={assistant}
      work={work}
      busy={busy}
      expanded={expanded}
      onToggle={onToggle}
      dense
    >
      <div className="flex flex-row flex-wrap items-center gap-x-4 gap-y-2">
        {/* `flex-1 basis-64` y NO `flex-1 min-w-0`: con `min-w-0` junto a un grupo de
            botones `shrink-0`, el bloque de identidad se estruja hasta una palabra por
            línea antes de que nada salte de fila. Con una base de 16rem, cuando ya no
            cabe, el que salta es el grupo de botones — que es lo que tiene que pasar. */}
        <div className="pointer-events-none relative flex flex-1 basis-64 items-center gap-4">
          <Avatar name={assistant.name} avatarUrl={assistant.avatarUrl ?? undefined} size={38} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <MemberHeadline member={assistant} t={t} expanded={expanded} />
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
        </div>
        <div className="relative flex shrink-0 flex-wrap gap-2">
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
    </ExpandableCard>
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
    <ExpandableCard
      member={person}
      work={work}
      busy={busy}
      expanded={expanded}
      onToggle={onToggle}
      dense
    >
      <div className="flex flex-row flex-wrap items-center gap-x-4 gap-y-2">
        <div className="pointer-events-none relative flex flex-1 basis-64 items-center gap-4">
          <Avatar name={person.name} avatarUrl={person.avatarUrl ?? undefined} size={38} />
          <div className="min-w-0 flex-1">
            <MemberHeadline member={person} t={t} expanded={expanded} />
            <Text as="p" size="xs" tone="muted" className="mt-0.5">
              {meta.join(' · ')}
            </Text>
          </div>
        </div>
        <div className="relative flex shrink-0 gap-2">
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
    </ExpandableCard>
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
  const { t, now, onResendInvite, reenvio } = work;
  const roleLabel =
    member.role === 'athlete'
      ? t.role_athlete
      : member.role === 'assistant_coach'
        ? t.role_assistant_coach
        : (member.specialty ?? t.role_staff);

  /**
   * A qué se le invitó: al equipo entero o a una temporada concreta.
   *
   * El miembro NO lleva el ámbito; lo lleva su tarea de aceptar (`tasks[].scope`), que es
   * quien lo sabe. Si no hay tarea —no debería pasar en una invitación, pero el contrato
   * lo permite— no se escribe nada en vez de suponer «todo el equipo».
   */
  const scopeInvitacion = member.tasks.find((task) => task.kind === 'accept_invite')?.scope;
  const ambito =
    scopeInvitacion?.kind === 'season'
      ? scopeInvitacion.seasonName
      : scopeInvitacion?.kind === 'team'
        ? t.scope_team
        : null;

  const days = daysUntil(member.expiresAtUtc, now);
  const expiry =
    days === null
      ? null
      : days < 0
        ? { label: t.expired, urgent: true }
        : days === 0
          ? { label: t.expires_today, urgent: true }
          : {
              label: interpolate(t.expires_in, { days }),
              urgent: days <= EXPIRY_WARNING_DAYS,
            };

  return (
    <ExpandableCard
      member={member}
      work={work}
      busy={busy}
      expanded={expanded}
      onToggle={onToggle}
      dense
    >
      <div className="flex flex-row flex-wrap items-start gap-x-4 gap-y-2">
        <div className="pointer-events-none relative flex flex-1 basis-64 items-start gap-4">
          <Avatar name={member.name} avatarUrl={member.avatarUrl ?? undefined} size={38} />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {/* NOMBRE Y CADUCIDAD EN LA MISMA LÍNEA, el correo debajo.
						    Antes el correo iba pegado al nombre en la misma línea de base y
						    la fila entera bailaba: un correo largo empujaba el galón fuera
						    de sitio y la línea de abajo quedaba a otra altura que la de la
						    invitación de al lado. */}
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <MemberHeadline member={member} t={t} expanded={expanded} />
              {expiry && <ChipCaducidad expiry={expiry} />}
            </div>

            {member.email && (
              <Text as="span" size="xs" tone="faint" truncate>
                {member.email}
              </Text>
            )}

            {/* LO QUE FALTABA, Y ESTÁ EN EL CONTRATO DESDE SIEMPRE.
						    Las filas de atleta y de asistente de arriba pintan los deportes
						    y el permiso; ésta no pintaba ninguno de los dos, así que la
						    misma persona se veía con menos información justo cuando aún se
						    puede corregir la invitación. Se eligen al invitar
						    (`invite-member-modal.tsx`) y luego desaparecían hasta que
						    aceptaba. */}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Text as="span" size="xs" tone="muted">
                {roleLabel}
              </Text>

              {'sports' in member && member.sports.length > 0 && (
                <SportRow
                  sports={member.sports}
                  labels={'sportLabels' in member ? member.sportLabels : []}
                  compact
                />
              )}

              {member.role === 'assistant_coach' && (
                <span className="flex items-center gap-1 text-[color:var(--color-text-muted)]">
                  <Icon name={member.permission === 'edit' ? 'session' : 'privacy'} size={13} />
                  <Text as="span" size="xs" tone="muted">
                    {member.permission === 'edit' ? t.permission_edit : t.permission_view}
                  </Text>
                </span>
              )}

              <Text as="span" size="xs" tone="muted">
                {interpolate(t.invited_on, {
                  date: formatDayMonth(member.invitedAtUtc, now),
                })}
              </Text>

              {/* EL ÁMBITO: a qué se le invitó. Sale de la tarea de aceptar, que
							    es quien lo sabe. Sin esto, dos invitaciones idénticas en
							    pantalla podían ser una al equipo entero y otra a una sola
							    temporada, y no había forma de distinguirlas. */}
              {ambito && (
                <Text as="span" size="xs" tone="muted">
                  {ambito}
                </Text>
              )}
            </div>
          </div>
        </div>
        <div className="relative flex shrink-0 flex-col items-end gap-1.5">
          <div className="flex gap-2">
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

          {/* EL RESULTADO DEL REENVIO, DICHO. Antes no se decia ni cuando iba bien
					    ni cuando fallaba: el boton giraba, volvia a su sitio, y ya. El aviso
					    es `role="status"` para que tambien lo oiga quien no ve la pantalla, y
					    va pegado al boton que lo produjo, no en una barra global: con dos
					    invitaciones en pantalla, un aviso arriba no dice a cual se refiere. */}
          {reenvio?.memberId === member.id && (
            <Text
              as="p"
              role="status"
              size="xs"
              weight="semibold"
              tone={reenvio.estado === 'ok' ? 'success' : 'danger'}
              className="max-w-[26ch] text-right leading-snug"
            >
              {reenvio.estado === 'ok' ? t.resend_ok : t.resend_error}
            </Text>
          )}
        </div>
      </div>
    </ExpandableCard>
  );
}

/**
 * La caducidad de una invitación, como CHIP y no como texto rojo suelto.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUÉ UN CHIP
 *
 * «Caducada» y «Caduca en 8 d» se distinguían SÓLO por el color de un texto de 12 px, en
 * una fila que ya tiene otros cuatro textos de 12 px en gris. Una invitación muerta y una
 * recién enviada se leían igual salvo que te pararas a leer.
 *
 * Y el color solo no vale: quien no distingue el rojo no ve ninguna diferencia. El chip
 * cambia FONDO, BORDE y PESO, y lleva su icono — tres señales además del color.
 *
 * Fondo `-soft` con tinta `-strong` del mismo tono, nunca color sobre color.
 */
function ChipCaducidad({
  expiry,
}: {
  expiry: { label: string; urgent: boolean };
}) {
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-[var(--radius-pill)] px-2 py-0.5 text-2xs font-semibold',
        expiry.urgent
          ? 'bg-[color:var(--color-danger-soft)] text-[color:var(--color-danger-strong)]'
          : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]',
      )}
    >
      <Icon name="clock" size={11} />
      {expiry.label}
    </span>
  );
}

// ─── El trabajo pendiente ────────────────────────────────────────────────────

/** Lo que las cuatro figuras necesitan para pintar su panel. Baja como un solo objeto. */
interface WorkContext {
  season: TeamSeasonRef | null;
  t: Dict;
  now: Date;
  calendarHref: string;
  activityByMember: ReadonlyMap<string, MemberActivity>;
  onResendInvite: (memberId: string) => void;
  reenvio?: { memberId: string; estado: 'ok' | 'error' } | null;
  onOpenPermissions: (memberId: string) => void;
  onRetryActivity: (memberId: string) => void;
}

/** Lo que dice el galón, en una frase: es lo que oye quien no ve el galón. */
function workSummary(member: TeamMember, t: Dict): string {
  const count = member.tasks.length;
  return count > 0 ? plural(count, t.work.pending_one, t.work.pending) : t.work.up_to_date;
}

/**
 * LA TARJETA ENTERA ES EL DISPARADOR.
 *
 * El botón va en `absolute inset-0` POR DEBAJO del contenido, no envolviéndolo: dentro
 * hay enlaces y botones, y un control dentro de otro no es HTML válido —el navegador se
 * inventa el árbol, el tabulador se salta la mitad y el lector anuncia dos cosas—. Lo
 * informativo lleva `pointer-events-none` y deja pasar el clic; los controles NO la
 * llevan y siguen siendo controles. Es el patrón de `athletes-view.tsx`.
 *
 * El disparador cubre LA CABECERA, no la tarjeta entera desplegada: si cubriera el panel,
 * leer una fila del registro lo cerraría en la cara.
 *
 * La etiqueta accesible dice el nombre Y cuánto le queda porque el chevrón y el galón son
 * dos señales visuales: sin la etiqueta, quien escucha la pantalla no sabe a quién abrir.
 */
function ExpandableCard({
  member,
  work,
  busy,
  expanded,
  onToggle,
  dense,
  children,
}: {
  member: TeamMember;
  work: WorkContext;
  busy: boolean;
  expanded: boolean;
  onToggle: (memberId: string) => void;
  /** Las filas de asistente, staff y pendiente son más apretadas que la del atleta. */
  dense?: boolean;
  children: React.ReactNode;
}) {
  const { t } = work;
  return (
    <Card padding="none">
      <CardBody className="gap-0">
        <div
          className={cn(
            'relative flex flex-col',
            dense ? 'gap-3 px-4 py-3' : 'gap-3.5 px-5 py-4',
            // La tarjeta se ilumina al pasar por encima: es lo único que anuncia, sin
            // haberla pulsado nunca, que aquí se puede pulsar.
            'transition-colors hover:bg-[color:var(--color-surface-muted)]/60',
          )}
        >
          <Button
            eventId="planning.team.member.toggle"
            variant="ghost"
            size="sm"
            aria-expanded={expanded}
            aria-controls={panelId(member.id)}
            aria-label={interpolate(t.toggle_aria, {
              name: member.name,
              work: workSummary(member, t),
            })}
            eventProps={{ memberId: member.id }}
            onClick={() => onToggle(member.id)}
            className="absolute inset-0 z-0 h-auto w-auto rounded-[var(--radius-lg)] p-0 hover:bg-transparent focus-visible:outline-offset-0 active:scale-100"
          />
          {children}
        </div>
        {expanded && (
          <div className={cn('relative', dense ? 'px-4 pb-3' : 'px-5 pb-4')}>
            <WorkPanel member={member} work={work} busy={busy} />
          </div>
        )}
      </CardBody>
    </Card>
  );
}

/**
 * Chevrón + NOMBRE + cuántas cosas le quedan. YA NO ES UN BOTÓN: el botón es la tarjeta.
 *
 * El galón es lo que hace que el desplegable sirva de algo sin abrirlo: sin él habría
 * que abrir a los siete para saber a quién hay que mirar.
 */
function MemberHeadline({
  member,
  t,
  expanded,
  nameSize = 'sm',
}: {
  member: TeamMember;
  t: Dict;
  expanded: boolean;
  nameSize?: 'sm' | 'xs';
}) {
  const count = member.tasks.length;
  return (
    <span className="flex min-w-0 max-w-full items-center gap-1.5">
      <Icon name={expanded ? 'chevron-down' : 'chevron-right'} size={14} aria-hidden />
      <Text as="span" size={nameSize} weight="semibold" tone="strong" truncate>
        {member.name}
      </Text>
      {count > 0 ? (
        <span className="inline-flex shrink-0 items-center rounded-[var(--radius-sm)] bg-[color:var(--color-surface-inset)] px-1.5 py-0.5">
          <Text as="span" size="xs" weight="semibold" tone="strong" className="tabular-nums">
            {plural(count, t.work.pending_one, t.work.pending)}
          </Text>
        </span>
      ) : (
        <Text as="span" size="xs" tone="faint" className="shrink-0">
          {t.work.up_to_date}
        </Text>
      )}
    </span>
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
      className="flex flex-col gap-5 border-t border-[color:var(--color-border-soft)] pt-3"
    >
      {/* 1 · LO QUE LE TOCA — el futuro. */}
      <section className="flex flex-col gap-2">
        <PanelTitle>
          {season ? interpolate(t.work.title, { season: season.name }) : t.work.title_no_season}
        </PanelTitle>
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
      </section>

      {/* 2 · LO QUE HA HECHO — el pasado. Van juntos y en este orden porque son la misma
          pregunta mirando a los dos lados: qué le debe al equipo y qué le ha aportado. */}
      <ActivitySection member={member} work={work} />
    </div>
  );
}

function PanelTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text as="h4" size="xs" weight="semibold" tone="faint" className="uppercase tracking-wide">
      {children}
    </Text>
  );
}

// ─── El registro: qué ha hecho esta persona ──────────────────────────────────

/**
 * Un pictograma por CLASE de cambio, del set que ya usa la aplicación. Ninguno nuevo y
 * ninguno de color: el panel no es un semáforo (ver la cabecera del archivo).
 */
const ACTION_ICON: Record<TeamMemberAction, string> = {
  'session.created': 'plus',
  'session.updated': 'session',
  'session.deleted': 'trash',
  'plan.version.activated': 'seasons',
  'metric.recorded': 'chart',
  'access.read': 'search',
};

function actionLabel(action: TeamMemberAction, t: Dict): string {
  const a = t.activity;
  switch (action) {
    case 'session.created':
      return a.action_session_created;
    case 'session.updated':
      return a.action_session_updated;
    case 'session.deleted':
      return a.action_session_deleted;
    case 'plan.version.activated':
      return a.action_plan_activated;
    case 'metric.recorded':
      return a.action_metric_recorded;
    case 'access.read':
      return a.action_read;
  }
}

/**
 * QUÉ HA HECHO, con sus cuatro estados y sin fundir dos de ellos.
 *
 * `undefined` en el mapa = todavía no se ha pedido (el panel acaba de abrirse), y se
 * pinta igual que cargando. Lista vacía NO es lo mismo y por eso no comparte rama: es
 * una respuesta, y hay que decirla con palabras.
 */
function ActivitySection({ member, work }: { member: TeamMember; work: WorkContext }) {
  const { t, now, activityByMember, onRetryActivity } = work;
  const a = t.activity;
  const activity = activityByMember.get(member.id);

  return (
    <section className="flex flex-col gap-2">
      <div className="flex flex-col gap-0.5">
        <PanelTitle>{a.title}</PanelTitle>
        <Text as="p" size="xs" tone="faint">
          {a.subtitle}
        </Text>
      </div>

      {!activity || activity.loading ? (
        <AutoSkeleton variant="list" items={2} />
      ) : activity.error ? (
        <div className="flex flex-col items-start gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] border-dashed px-4 py-3">
          <Text as="p" size="xs" tone="muted">
            {a.error}
          </Text>
          <Button
            eventId="planning.team.member.activity.retry"
            variant="secondary"
            size="sm"
            eventProps={{ memberId: member.id }}
            onClick={() => onRetryActivity(member.id)}
          >
            {t.retry}
          </Button>
        </div>
      ) : activity.entries.length === 0 ? (
        <NoRegistryHint member={member} t={t} />
      ) : (
        <>
          <ul className="flex flex-col gap-1">
            {activity.entries.map((entry) => (
              <li key={entry.id}>
                <ActivityRow entry={entry} t={t} now={now} />
              </li>
            ))}
          </ul>
          {activity.hasMore && (
            <Text as="p" size="xs" tone="faint">
              {interpolate(a.more, { count: activity.entries.length })}
            </Text>
          )}
        </>
      )}
    </section>
  );
}

/**
 * UNA ENTRADA DEL REGISTRO: qué hizo, sobre qué, cuándo y en qué temporada.
 *
 * La LECTURA se distingue del resto y no por capricho: las demás entradas son ESCRITURAS
 * —«programó», «cambió»— y ésta es «miró la ficha de tu atleta», que es la pregunta que
 * hoy no contesta nadie y la que importa cuando alguien sólo tiene permiso de lectura.
 * Por eso cambia de fondo y lleva su chapa: tiene que encontrarse recorriendo la lista.
 *
 * `resourceHref` viaja en el contrato y NO se pinta como enlace: es un camino de
 * servidor, sin locale, y un `<a href>` con él se saltaría el router de idioma (B9).
 * Cuando traiga destinos de verdad, la fila los resolverá con los builders de `ROUTES`.
 */
function ActivityRow({ entry, t, now }: { entry: TeamMemberChange; t: Dict; now: Date }) {
  const a = t.activity;
  const read = entry.action === 'access.read';
  // Quien actuó no siempre es la persona: el asistente programa y el sistema activa. Sin
  // decirlo, el panel le atribuye a alguien algo que no hizo — el «yo no puse eso».
  const behalf =
    entry.actor.kind === 'siku'
      ? a.actor_siku
      : entry.actor.kind === 'system'
        ? a.actor_system
        : null;

  const meta = [
    entry.scope.kind === 'season' ? (entry.scope.seasonName ?? a.scope_team) : a.scope_team,
    formatRelative(entry.atUtc, now),
    behalf,
  ].filter(Boolean) as string[];

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-[var(--radius-md)] px-3 py-2',
        read && 'bg-[color:var(--color-surface-inset)]',
      )}
    >
      <Icon name={ACTION_ICON[entry.action]} size={14} aria-hidden className="mt-0.5 shrink-0" />
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-0.5">
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <Text as="span" size="xs" weight="semibold" tone="strong">
            {actionLabel(entry.action, t)}
          </Text>
          <Text as="span" size="xs" tone="muted">
            {entry.resourceLabel}
          </Text>
        </div>
        <div className="flex flex-wrap items-baseline gap-x-2">
          {/* DE QUÉ TEMPORADA ES, CUÁNDO fue y QUIÉN lo hizo de verdad, en una línea y
              separados por punto medio. Lo que no cuelga de ninguna temporada lo dice con
              todas las letras: bajo el título de una temporada, callarlo la haría suya. */}
          <Text as="span" size="xs" tone="faint">
            {meta.join(' · ')}
          </Text>
        </div>
      </div>
      {read && (
        <Text
          as="span"
          size="xs"
          weight="semibold"
          tone="muted"
          className="shrink-0 rounded-[var(--radius-sm)] border border-[color:var(--color-border-soft)] px-1.5 py-0.5 uppercase tracking-wide"
        >
          {a.read_flag}
        </Text>
      )}
    </div>
  );
}

/**
 * SIN ENTRADAS NO SE DICE «no ha hecho nada». Serían dos afirmaciones distintas:
 *
 *  · Quien NO ha aceptado la invitación no ha podido tocar nada, y eso SÍ se puede
 *    afirmar: lo escribe su propio `status`, que es un dato con productor.
 *  · Quien está dentro y no tiene entradas es otra cosa: las sesiones, las versiones del
 *    plan y las métricas todavía no guardan autor (ver `member-activity.contract.ts`).
 *    Falta el REGISTRO, no la actividad. Escribir «sin actividad» aquí sería inventar un
 *    hecho sobre una persona a partir de un hueco del backend.
 */
function NoRegistryHint({ member, t }: { member: TeamMember; t: Dict }) {
  const a = t.activity;
  const invited = member.status === 'invited';
  return (
    <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] border-dashed px-4 py-3">
      <Text as="p" size="xs" weight="semibold" tone="muted">
        {invited ? a.empty_invited_title : a.empty_title}
      </Text>
      <Text as="p" size="xs" tone="faint" className="leading-relaxed">
        {interpolate(invited ? a.empty_invited_body : a.empty_body, {
          name: member.name,
        })}
      </Text>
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
          : {
              label: interpolate(t.expires_in, { days }),
              urgent: days <= EXPIRY_WARNING_DAYS,
            };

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
      {/* LA CABECERA ENTERA es el disparador, no el chevrón: aquí no hay nada más que
          pulsar dentro, así que basta con que el botón ocupe la línea completa —sin
          `absolute inset-0` ni contenido que esquivar—. Se pulsa el título, el número y
          el recuento de trabajo pendiente por igual. */}
      <Button
        eventId="planning.team.section.toggle"
        variant="ghost"
        size="sm"
        fullWidth
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="h-auto justify-start gap-2 whitespace-normal rounded-[var(--radius-md)] px-2 py-1.5 normal-case"
      >
        <Icon name={open ? 'chevron-down' : 'chevron-right'} size={14} aria-hidden />
        <Text as="h3" size="sm" weight="semibold" tone="strong">
          {title}
        </Text>
        <Text as="span" size="xs" weight="semibold" tone="faint" className="tabular-nums">
          {people.length}
        </Text>
        {withWork > 0 && (
          <Text as="span" size="xs" tone="muted">
            {plural(withWork, t.work.section_pending_one, t.work.section_pending)}
          </Text>
        )}
      </Button>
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
