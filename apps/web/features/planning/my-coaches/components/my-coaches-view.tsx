'use client';

// figma-frame: /season/[seasonSlug]/my-coaches
// my-coaches-view.tsx — visual PURO de planning/my-coaches (R014). Recibe
// MyCoachesViewProps; NO importa api/ runtime (B8): sólo tipos del contrato.
//
// QUÉ CUENTA ESTA PANTALLA, EN ESTE ORDEN:
//   1. Lo que ESPERA UNA DECISIÓN — un coach que pide entrenarte. Va arriba del todo
//      porque es lo único que caduca y lo único que no se puede resolver en ningún
//      otro sitio de la app.
//   2. Quién te entrena AHORA y QUÉ VE DE TI. El bloque de permisos no es un detalle
//      de la ficha: es la razón de existir de la pantalla. Ceder tu plan es una cosa
//      y ceder tu sueño y tu peso es otra, y hasta ahora el atleta no tenía dónde
//      mirarlo ni dónde retirarlo.
//   3. Lo que está EN EL AIRE — invitaciones enviadas, con su caducidad.
//   4. Lo que YA PASÓ, en gris y comprimido: es historial, no gestión.
//
// COLOR: el único color de dato es el del DEPORTE (la baldosa). El estado se dice con
// la sección en la que cae cada tarjeta, no con una píldora de color por fila — con
// cuatro estados y cuatro colores la pantalla se lee como un semáforo roto. Sólo el
// rojo aparece, y sólo cuando algo caduca de verdad.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { AutoSkeleton, Button, Card, CardBody, Icon, Pill, SportTile, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import { useState } from 'react';
import {
  daysUntil,
  formatDayMonth,
  formatMonthYear,
  formatRelative,
  formatSpan,
} from '../../roster-dates';
import type { Coach, CoachRequest } from '../api/contracts/my-coaches.contract';
import type { MyCoachesViewProps } from './my-coaches-view-props';

type Dict = (typeof PLANNING_DICTIONARIES)['es']['my_coaches'];

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

/** Plantilla singular o plural según `count`. "1 pendientes" se leía mal. */
function plural(count: number, one: string, other: string): string {
  return interpolate(count === 1 ? one : other, { count });
}

/** Umbral a partir del cual una invitación deja de ser un trámite y es un aviso. */
const EXPIRY_WARNING_DAYS = 3;

// ─── Agrupar por ÁMBITO, no por estado ──────────────────────────────────────
//
// La pantalla agrupaba por estado de la relación —activos, invitados, pasados—, que
// contesta «¿qué me falta hacer?»: una pregunta de trámite, de una vez al mes. No
// contestaba ninguna de las dos preguntas de trabajo, que son «¿quién toca ESTA
// temporada?» y «¿quién me ve entero?».
//
// Ahora la SECCIÓN dice a qué te tocan y la FILA dice quién es y qué ve. Las dos
// preguntas se contestan sin abrir nada, que es la única forma de que una pantalla de
// administración se use de verdad.
//
// El estado no desaparece: baja de rango. Lo que espera decisión sube arriba del todo,
// lo que ya pasó se colapsa abajo, y una invitación pendiente vive DENTRO del ámbito al
// que se invitó —con su caducidad— porque ahí es donde se entiende qué se está ofreciendo.

interface ScopeGroup {
  key: string;
  title: string;
  hint: string;
  coaches: Coach[];
}

function groupByScope(
  coaches: Coach[],
  t: Dict,
): { all: ScopeGroup | null; seasons: ScopeGroup[]; undeclared: ScopeGroup | null } {
  // Sólo relaciones VIVAS: las pasadas son historial y van aparte, colapsadas.
  const live = coaches.filter((c) => c.relationship !== 'past');

  const allCoaches = live.filter((c) => c.target?.kind === 'coaching');
  const undeclaredCoaches = live.filter((c) => !c.target);

  // Una temporada por sección, en el orden en que aparecen. El nombre viaja con el
  // destino (`seasonName`), así que no hace falta volver a pedir la lista de temporadas
  // para poder titular la sección.
  const bySeason = new Map<string, { name: string; coaches: Coach[] }>();
  for (const coach of live) {
    if (coach.target?.kind !== 'season' || !coach.target.seasonId) continue;
    const id = coach.target.seasonId;
    const entry = bySeason.get(id) ?? { name: coach.target.seasonName ?? id, coaches: [] };
    entry.coaches.push(coach);
    bySeason.set(id, entry);
  }

  return {
    all:
      allCoaches.length > 0
        ? { key: 'all', title: t.scope_all, hint: t.scope_all_hint, coaches: allCoaches }
        : null,
    seasons: [...bySeason.entries()].map(([id, entry]) => ({
      key: `season-${id}`,
      title: entry.name,
      hint: interpolate(t.scope_season_hint, {
        count: entry.coaches.reduce((sum, c) => sum + c.sessionsPlanned, 0),
      }),
      coaches: entry.coaches,
    })),
    undeclared:
      undeclaredCoaches.length > 0
        ? {
            key: 'undeclared',
            title: t.scope_undeclared,
            hint: t.scope_undeclared_hint,
            coaches: undeclaredCoaches,
          }
        : null,
  };
}

export function MyCoachesView({
  coaches,
  requests,
  loading,
  error,
  now,
  onMessageCoach,
  messagingBusy,
  pendingId,
  onRetry,
  onInvite,
  onResendInvite,
  onDecideRequest,
  onOpenAccess,
  onEndRelationship,
}: MyCoachesViewProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_coaches;

  const active = coaches.filter((c) => c.relationship === 'active');
  const invited = coaches.filter((c) => c.relationship === 'invited');
  const past = coaches.filter((c) => c.relationship === 'past');
  const { all, seasons, undeclared } = groupByScope(coaches, t);
  // El historial arranca cerrado: es la prueba de por qué tu plan es como es, no gestión.
  const [pastOpen, setPastOpen] = useState(false);

  const summary = [
    active.length > 0 ? plural(active.length, t.summary_active_one, t.summary_active) : null,
    invited.length > 0 ? plural(invited.length, t.summary_pending_one, t.summary_pending) : null,
    past.length > 0 ? plural(past.length, t.summary_past_one, t.summary_past) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  /** Una fila por coach, con la forma que le toque según su estado. */
  const renderCoach = (coach: Coach) =>
    coach.relationship === 'invited' ? (
      <InvitedCoachRow
        coach={coach}
        t={t}
        now={now}
        busy={pendingId === coach.id}
        onResend={onResendInvite}
        onCancel={onEndRelationship}
      />
    ) : (
      <ActiveCoachCard
        coach={coach}
        t={t}
        now={now}
        onMessageCoach={onMessageCoach}
        messagingBusy={messagingBusy}
        busy={pendingId === coach.id}
        onOpenAccess={onOpenAccess}
        onEnd={onEndRelationship}
      />
    );

  return (
    <div
      data-page-id="PAGE-R014-MyCoaches"
      data-figma-frame="R014"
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
              R014
            </Pill>
          </div>
          <Text as="h2" family="display" size="3xl" weight="semibold" tone="strong">
            {t.title}
          </Text>
          {/* DOS líneas y no una. La primera dice QUÉ ES esta pantalla frente a Teams:
              la misma persona ve dos listas de personas y hasta ahora nada explicaba que
              una es «los que me ven a mí» y la otra «los que veo yo» — el único sitio
              donde estaba escrito era un comentario de código. La segunda es el recuento,
              que en cuanto hay gente dice más que cualquier frase de manual. */}
          <Text as="p" size="sm" tone="muted">
            {t.vs_team}
          </Text>
          <Text as="p" size="xs" tone="faint">
            {summary || t.subtitle}
          </Text>
        </div>
        <Button eventId="planning.coaches.invite" size="sm" onClick={() => onInvite()}>
          {t.invite}
        </Button>
      </header>

      {loading ? (
        <AutoSkeleton variant="list" items={4} />
      ) : error ? (
        <ErrorState message={t.error} retryLabel={t.retry} onRetry={onRetry} />
      ) : coaches.length === 0 && requests.length === 0 ? (
        <EmptyHint>{t.empty}</EmptyHint>
      ) : (
        <div className="flex flex-col gap-7">
          {requests.length > 0 && (
            <Section title={t.section_requests} count={requests.length} accent>
              <ul className="flex flex-col gap-3">
                {requests.map((request) => (
                  <li key={request.id}>
                    <RequestCard
                      request={request}
                      t={t}
                      now={now}
                      busy={pendingId === request.id}
                      onDecide={onDecideRequest}
                    />
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {/* Todo mi entrenamiento → una sección por temporada → sin ámbito declarado.
              Ese orden va de lo más amplio a lo más acotado, que es como se pregunta:
              primero «¿quién me ve entero?» y después «¿quién toca esto». */}
          {all && <ScopeSection group={all}>{all.coaches.map(renderCoach)}</ScopeSection>}

          {seasons.map((group) => (
            <ScopeSection key={group.key} group={group}>
              {group.coaches.map(renderCoach)}
            </ScopeSection>
          ))}

          {/* Sección deliberadamente incómoda: es el estado por defecto de todo lo que ya
              existía (`target` es opcional y hoy nadie lo manda), y ponerle nombre propio
              convierte una deuda invisible en una lista que se puede vaciar. Esconderla
              dentro de «todo mi entrenamiento» sería el error que ya se cometió una vez. */}
          {undeclared && (
            <ScopeSection group={undeclared} warn>
              {undeclared.coaches.map(renderCoach)}
            </ScopeSection>
          )}

          {past.length > 0 && (
            <section className="flex flex-col gap-3">
              <Button
                eventId="planning.coaches.past.toggle"
                variant="ghost"
                size="sm"
                aria-expanded={pastOpen}
                onClick={() => setPastOpen((open) => !open)}
                className="h-auto w-fit gap-2 p-0 normal-case"
              >
                <Icon name={pastOpen ? 'chevron-down' : 'chevron-right'} size={14} aria-hidden />
                <Text as="span" size="sm" weight="semibold" tone="muted">
                  {t.scope_past}
                </Text>
                <Text as="span" size="xs" weight="semibold" tone="faint" className="tabular-nums">
                  {past.length}
                </Text>
              </Button>
              {pastOpen && (
                <ul className="flex flex-col gap-2">
                  {past.map((coach) => (
                    <li key={coach.id}>
                      <PastCoachRow coach={coach} t={t} onReinvite={() => onInvite(coach)} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}

// ─── Secciones ───────────────────────────────────────────────────────────────

/**
 * Sección de ÁMBITO: el título dice a qué te tocan y el pie dice qué significa eso. La
 * consecuencia va escrita —«te ven en todas tus temporadas»— porque sin ella el título es
 * una etiqueta y con ella es una frase que se puede comprobar.
 */
function ScopeSection({
  group,
  warn,
  children,
}: {
  group: ScopeGroup;
  /** Marca «sin ámbito declarado»: no es un error, pero tiene que incomodar. */
  warn?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <div className="flex items-center gap-2">
          {warn && (
            <span aria-hidden className="h-4 w-1 rounded-full bg-[color:var(--color-text-faint)]" />
          )}
          <Text as="h3" size="sm" weight="semibold" tone="strong">
            {group.title}
          </Text>
          <Text as="span" size="xs" weight="semibold" tone="faint" className="tabular-nums">
            {group.coaches.length}
          </Text>
        </div>
        <Text as="p" size="xs" tone="faint">
          {group.hint}
        </Text>
      </div>
      <ul className="flex flex-col gap-3">
        {group.coaches.map((coach, i) => (
          <li key={coach.id}>{(children as React.ReactNode[])[i]}</li>
        ))}
      </ul>
    </section>
  );
}

function Section({
  title,
  count,
  accent,
  children,
}: {
  title: string;
  count: number;
  /** Marca la sección que pide una decisión. Un solo acento en toda la pantalla. */
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        {accent && (
          <span aria-hidden className="h-4 w-1 rounded-full bg-[color:var(--color-primary)]" />
        )}
        <Text as="h3" size="sm" weight="semibold" tone="strong">
          {title}
        </Text>
        <Text as="span" size="xs" weight="semibold" tone="faint" className="tabular-nums">
          {count}
        </Text>
      </div>
      {children}
    </section>
  );
}

// ─── Solicitud entrante ──────────────────────────────────────────────────────

function RequestCard({
  request,
  t,
  now,
  busy,
  onDecide,
}: {
  request: CoachRequest;
  t: Dict;
  now: Date;
  busy: boolean;
  onDecide: (requestId: string, decision: 'accept' | 'reject') => void;
}) {
  // Las señales que de verdad se leen antes de aceptar a un desconocido: a cuánta
  // gente entrena, cuántos conocidos tenéis en común y si está en tu ciudad.
  const facts = [
    plural(request.athleteCount, t.request_athletes_one, t.request_athletes),
    request.mutualCount > 0 ? interpolate(t.request_mutuals, { count: request.mutualCount }) : null,
    request.city,
  ].filter(Boolean) as string[];

  return (
    <Card padding="none" className="overflow-hidden">
      <CardBody className="gap-4 px-5 py-4">
        <div className="flex items-start gap-4">
          <Avatar name={request.name} avatarUrl={request.avatarUrl ?? undefined} size={44} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <Text as="span" size="sm" weight="semibold" tone="strong">
                {request.name}
              </Text>
              <Text as="span" size="xs" tone="muted">
                {t.request_wants}
              </Text>
              <Text as="span" size="xs" tone="faint" className="ml-auto">
                {formatRelative(request.createdAtUtc, now)}
              </Text>
            </div>
            <SportRow sports={request.sports} labels={request.sportLabels} />
            <Text as="p" size="xs" tone="muted">
              {facts.join(' · ')}
            </Text>
          </div>
        </div>

        {request.message && (
          // La nota va en su propio bloque y no como una línea más: es lo que más se
          // lee antes de decidir, y apretada entre metadatos no se lee.
          <Text
            as="p"
            size="sm"
            tone="muted"
            className="rounded-[var(--radius-md)] bg-[color:var(--color-surface-inset)] px-4 py-3 leading-relaxed"
          >
            {request.message}
          </Text>
        )}

        <div className="flex justify-end gap-2">
          <Button
            eventId="planning.coaches.request.reject"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onDecide(request.id, 'reject')}
          >
            {t.request_reject}
          </Button>
          <Button
            eventId="planning.coaches.request.accept"
            size="sm"
            loading={busy}
            onClick={() => onDecide(request.id, 'accept')}
          >
            {t.request_accept}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

// ─── Coach activo ────────────────────────────────────────────────────────────

function ActiveCoachCard({
  coach,
  t,
  now,
  onMessageCoach,
  messagingBusy,
  busy,
  onOpenAccess,
  onEnd,
}: {
  coach: Coach;
  t: Dict;
  now: Date;
  onMessageCoach: (coachId: string) => void;
  messagingBusy: boolean;
  busy: boolean;
  onOpenAccess: (coachId: string) => void;
  onEnd: (coachId: string) => void;
}) {
  const span = formatSpan(coach.since, undefined);
  const meta = [
    coach.since ? interpolate(t.since, { date: formatMonthYear(coach.since) }) : null,
    span ? interpolate(t.span, { span }) : null,
    plural(coach.sessionsPlanned, t.sessions_planned_one, t.sessions_planned),
    coach.lastActivityAtUtc
      ? interpolate(t.last_activity, { when: formatRelative(coach.lastActivityAtUtc, now) })
      : t.never_active,
  ].filter(Boolean) as string[];

  return (
    <Card padding="none">
      <CardBody className="gap-3.5 px-5 py-4">
        <div className="flex items-start gap-4">
          <Avatar name={coach.name} avatarUrl={coach.avatarUrl ?? undefined} size={44} />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
              <Text as="span" size="sm" weight="semibold" tone="strong">
                {coach.name}
              </Text>
              {/* QUÉ ES, del vocabulario cerrado, y sólo después el matiz en texto libre.
                  «Fisioterapeuta» contesta «¿a quién llamo?»; «Técnica de nado» afina. */}
              {coach.professionalKind && (
                <Text as="span" size="xs" weight="medium" tone="muted">
                  {t.invite_modal.kind_options[coach.professionalKind]}
                </Text>
              )}
              {coach.role &&
                coach.role !== t.invite_modal.kind_options[coach.professionalKind ?? 'other'] && (
                  <Text as="span" size="xs" tone="faint">
                    {coach.role}
                  </Text>
                )}
            </div>
            <SportRow sports={coach.sports} labels={coach.sportLabels} />
            <Text as="p" size="xs" tone="muted">
              {meta.join(' · ')}
            </Text>
          </div>
        </div>

        <AccessRow access={coach.access} t={t} />

        <div className="flex flex-wrap justify-end gap-2">
          {/* Abre el hilo CON esta persona, no la bandeja entera. Deja de ser un enlace y
              pasa a ser un botón porque el destino no se conoce hasta que el servidor
              devuelve (o crea) el hilo. */}
          <Button
            eventId="planning.coaches.message"
            variant="secondary"
            size="sm"
            disabled={messagingBusy}
            eventProps={{ coachId: coach.id }}
            onClick={() => onMessageCoach(coach.id)}
          >
            <Icon name="message" size={14} aria-hidden />
            {t.action_message}
          </Button>
          <Button
            eventId="planning.coaches.access.open"
            variant="secondary"
            size="sm"
            disabled={busy}
            onClick={() => onOpenAccess(coach.id)}
          >
            <Icon name="shield" size={14} aria-hidden />
            {t.action_access}
          </Button>
          <Button
            eventId="planning.coaches.end.open"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onEnd(coach.id)}
          >
            {t.action_end}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

/**
 * "Ve de ti: Plan · Actividades · Métricas · Salud" con lo concedido en negro y lo
 * retirado tachado en gris. Enseñar SÓLO lo concedido escondería la mitad de la
 * información que importa: lo que un coach NO ve es tan tranquilizador como lo que ve.
 */
function AccessRow({ access, t }: { access: Coach['access']; t: Dict }) {
  const items = [
    { granted: access.plan, label: t.access_plan },
    { granted: access.activities, label: t.access_activities },
    { granted: access.metrics, label: t.access_metrics },
    { granted: access.health, label: t.access_health },
  ];
  const none = items.every((i) => !i.granted);

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 border-t border-[color:var(--color-border-soft)] pt-3">
      <Text as="span" size="xs" weight="semibold" tone="faint" className="uppercase tracking-wide">
        {t.access_title}
      </Text>
      {none ? (
        <Text as="span" size="xs" tone="muted">
          {t.access_none}
        </Text>
      ) : (
        items.map((item) => (
          <span
            key={item.label}
            className={cn(
              'inline-flex items-center gap-1 rounded-[var(--radius-sm)] px-2 py-0.5 text-xs',
              item.granted
                ? 'bg-[color:var(--color-surface-inset)] font-semibold text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-text-faint)] line-through',
            )}
          >
            {item.granted && <Icon name="check" size={12} aria-hidden />}
            {item.label}
          </span>
        ))
      )}
    </div>
  );
}

// ─── Invitación enviada ──────────────────────────────────────────────────────

function InvitedCoachRow({
  coach,
  t,
  now,
  busy,
  onResend,
  onCancel,
}: {
  coach: Coach;
  t: Dict;
  now: Date;
  busy: boolean;
  onResend: (coachId: string) => void;
  onCancel: (coachId: string) => void;
}) {
  const days = daysUntil(coach.expiresAtUtc, now);
  // Una invitación sin caducidad visible no se puede gestionar: no sabes si reenviarla
  // o si ya no sirve de nada.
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
      <CardBody className="flex-row flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
        <Avatar name={coach.name} avatarUrl={coach.avatarUrl ?? undefined} size={36} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <Text as="span" size="sm" weight="semibold" tone="strong" truncate>
              {coach.name}
            </Text>
            {coach.email && (
              <Text as="span" size="xs" tone="faint" truncate>
                {coach.email}
              </Text>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <SportRow sports={coach.sports} labels={coach.sportLabels} compact />
            <Text as="span" size="xs" tone="muted">
              {interpolate(t.invited_on, { date: formatDayMonth(coach.invitedAtUtc, now) })}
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
            eventId="planning.coaches.invite.resend"
            variant="secondary"
            size="sm"
            loading={busy}
            onClick={() => onResend(coach.id)}
          >
            {t.action_resend}
          </Button>
          <Button
            eventId="planning.coaches.end.open"
            variant="ghost"
            size="sm"
            disabled={busy}
            onClick={() => onCancel(coach.id)}
          >
            {t.action_cancel}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

// ─── Relación pasada ─────────────────────────────────────────────────────────

function PastCoachRow({
  coach,
  t,
  onReinvite,
}: {
  coach: Coach;
  t: Dict;
  onReinvite: () => void;
}) {
  const span = formatSpan(coach.since, coach.endedAtUtc);
  const meta = [
    coach.endedAtUtc ? interpolate(t.ended_on, { date: formatMonthYear(coach.endedAtUtc) }) : null,
    span,
    plural(coach.sessionsPlanned, t.sessions_planned_one, t.sessions_planned),
  ].filter(Boolean) as string[];

  return (
    // Historial: el mismo contenido, con menos peso. Sin fondo propio ni sombra, para
    // que no compita con lo que sí pide gestión.
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] px-4 py-3">
      <Avatar
        name={coach.name}
        avatarUrl={coach.avatarUrl ?? undefined}
        size={32}
        className="opacity-70"
      />
      <div className="min-w-0 flex-1">
        <Text as="span" size="sm" weight="semibold" tone="muted" truncate>
          {coach.name}
        </Text>
        <Text as="p" size="xs" tone="faint" className="mt-0.5">
          {[coach.sportLabels.join(' · '), ...meta].filter(Boolean).join(' · ')}
        </Text>
      </div>
      <Button eventId="planning.coaches.invite" variant="link" size="sm" onClick={onReinvite}>
        {t.action_reinvite}
      </Button>
    </div>
  );
}

// ─── Piezas compartidas ──────────────────────────────────────────────────────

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
        <SportTile key={sport} sport={sport} size={compact ? 18 : 22} label={labels[i] ?? sport} />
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
      <Button eventId="planning.coaches.retry" variant="secondary" size="sm" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}

function CoachesSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[132px] animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
