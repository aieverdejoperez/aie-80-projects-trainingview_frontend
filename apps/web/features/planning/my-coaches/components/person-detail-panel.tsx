'use client';

// person-detail-panel.tsx — LA FICHA DE UNA PERSONA (R014), abierta.
//
// Contesta CUATRO PREGUNTAS, en este orden y sin que haya que buscar nada:
//   1. QUIÉN ES     — nombre, qué es, desde cuándo y qué te entrena.
//   2. QUÉ VE DE TI — los cuatro ámbitos, con lo retirado TACHADO. Es el mismo criterio
//      de la fila (`AccessRow`) y se reutiliza tal cual: enseñar lo que alguien NO ve
//      tranquiliza tanto como enseñar lo que ve, y aquí no puede decir otra cosa.
//   3. SOBRE QUÉ TEMPORADAS — su `target`, que hasta ahora se guardaba y no se pintaba.
//   4. QUÉ HA HECHO — el registro de autoría. Es lo nuevo de verdad.
//
// POR QUÉ UN PANEL LATERAL Y NO UN MODAL
//
// Es el mismo criterio que ya se escribió para el detalle de una factura
// (`features/business/billing/components/billing-view.tsx`), y aquí aprieta más:
//
//  · Esto se lee COMPARANDO. «¿Quién de los tres tocó mi plan esta semana?», «¿quién ha
//    mirado mi salud?»: se abre a una persona, se mira, se pasa a la siguiente. Un modal
//    apaga la lista y obliga a cerrar y volver a encontrar la fila en cada salto; el
//    panel la deja a la vista y el contexto —en qué sección de ámbito estaba esa
//    persona— no se pierde.
//  · La ficha es ALTA Y ESTRECHA: cuatro bloques apilados y el último es una lista que
//    crece. Eso cabe en una columna de 560 px y no en una caja centrada y ancha, que
//    obligaría a partir el registro en dos columnas o a recortarlo.
//  · Y no es un formulario: no hay nada que confirmar ni que cancelar. Un modal —que
//    existe para interrumpir hasta que decides— prometería una decisión que aquí no hay.
//
// Se monta sobre Radix Dialog, como los otros tres diálogos de la feature, para no
// reimplementar el foco atrapado ni el Escape.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { AutoSkeleton, Button, Icon, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { formatMonthYear, formatRelative, formatSpan } from '../../roster-dates';
import type { Coach } from '../api/contracts/my-coaches.contract';
import type { AuthoredAction, AuthoredChange } from '../api/contracts/person-activity.contract';
import { AccessRow, Avatar, SportRow } from './my-coaches-view';

type Dict = (typeof PLANNING_DICTIONARIES)['es']['my_coaches'];

export interface PersonDetailPanelProps {
  /** `null` = no hay ficha abierta. El panel no se pinta. */
  coach: Coach | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** El mismo instante que el resto de la pantalla (ver `roster-dates.ts`). */
  now: Date;
  entries: AuthoredChange[];
  /** El servidor tiene más de lo que cabe en una página. */
  hasMore: boolean;
  activityLoading: boolean;
  activityError: boolean;
  onRetryActivity: () => void;
}

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_m, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

/**
 * Un pictograma por clase de cambio. La LECTURA no está aquí: se resuelve aparte porque
 * cuando lo leído es salud el icono tiene que ser el escudo, que es la marca que usa
 * toda la aplicación para la categoría especial.
 */
const ACTION_ICON: Record<AuthoredAction, string> = {
  'session.created': 'plus',
  'session.updated': 'session',
  'session.deleted': 'trash',
  'plan.version.activated': 'seasons',
  'metric.recorded': 'chart',
  'access.read': 'search',
};

function actionLabel(action: AuthoredAction, t: Dict): string {
  const p = t.person_panel;
  switch (action) {
    case 'session.created':
      return p.action_session_created;
    case 'session.updated':
      return p.action_session_updated;
    case 'session.deleted':
      return p.action_session_deleted;
    case 'plan.version.activated':
      return p.action_plan_activated;
    case 'metric.recorded':
      return p.action_metric_recorded;
    case 'access.read':
      return p.action_read;
  }
}

/**
 * ¿Lo que miró era tu SALUD?
 *
 * El registro todavía no dice qué ámbito se leyó —`AuthoredChange` no lleva `scope`—,
 * así que se deduce de lo único que hay: es una lectura, no cuelga de ninguna temporada
 * (la salud no es de una temporada, lo dice el propio contrato) y esa persona tiene
 * concedido el ámbito sensible. El día que la entrada lleve `scope`, esto se sustituye
 * por la comprobación de verdad y la ficha no cambia.
 */
function isHealthRead(entry: AuthoredChange, coach: Coach): boolean {
  // `some` sobre las concesiones: da igual por cuál de ellas tenga la salud concedida —
  // basta una para que la lectura pueda ser de salud. La comprobación buena, cuando la
  // entrada lleve `scope`, mirará la concesión concreta.
  return (
    entry.action === 'access.read' &&
    entry.seasonId === null &&
    coach.grants.some((grant) => grant.access.health)
  );
}

export function PersonDetailPanel({
  coach,
  open,
  onOpenChange,
  now,
  entries,
  hasMore,
  activityLoading,
  activityError,
  onRetryActivity,
}: PersonDetailPanelProps) {
  const t = useDict(PLANNING_DICTIONARIES).my_coaches;
  const p = t.person_panel;

  if (!coach) return null;

  const kindLabel = coach.professionalKind
    ? t.invite_modal.kind_options[coach.professionalKind]
    : (coach.role ?? p.no_kind);

  const span = formatSpan(coach.since, coach.endedAtUtc);
  const who = [
    coach.since ? interpolate(t.since, { date: formatMonthYear(coach.since) }) : null,
    span ? interpolate(t.span, { span }) : null,
    coach.sessionsPlanned > 0
      ? interpolate(t.sessions_planned, { count: coach.sessionsPlanned })
      : null,
  ].filter(Boolean) as string[];

  // A QUÉ te toca: UNA LÍNEA POR CONCESIÓN. Antes era una sola —el coach tenía un único
  // `target`— y eso obligaba a callar el resto de temporadas en las que esa persona entra.
  // Sin concesiones no se inventa nada: se dice que no alcanza a ninguna, que es
  // exactamente lo que significa la lista vacía.
  const scopes =
    coach.grants.length > 0
      ? coach.grants.map((grant) => ({
          key: grant.id,
          title:
            grant.target.kind === 'season'
              ? (grant.target.seasonName ?? grant.target.seasonId ?? t.scope_undeclared)
              : t.scope_all,
          hint: grant.target.kind === 'season' ? p.scope_season_hint : t.scope_all_hint,
        }))
      : [
          {
            key: 'none',
            title: t.scope_undeclared,
            hint: t.scope_undeclared_hint,
          },
        ];

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* Velo claro y sin desenfoque: la lista de detrás tiene que seguir siendo
            legible, porque es de donde se salta a la siguiente persona. */}
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/25 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-R014-Coaches-PersonPanel"
          aria-label={p.aria}
          className={cn(
            'fixed inset-y-0 right-0 z-50 flex w-[min(560px,100vw)] flex-col border-[color:var(--color-border)] border-l bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:slide-in-from-right data-[state=closed]:slide-out-to-right',
          )}
        >
          <header className="flex items-start gap-4 border-[color:var(--color-border-soft)] border-b px-6 py-5">
            <Avatar name={coach.name} avatarUrl={coach.avatarUrl ?? undefined} size={48} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <Dialog.Title asChild>
                <Text as="h2" size="lg" weight="bold" tone="strong" truncate>
                  {coach.name}
                </Text>
              </Dialog.Title>
              <Dialog.Description asChild>
                <Text as="p" size="sm" tone="muted">
                  {kindLabel}
                </Text>
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <Button
                eventId="planning.coaches.person.close"
                eventProps={{ coachId: coach.id }}
                variant="ghost"
                size="sm"
                aria-label={p.close}
                className="h-auto p-1.5"
              >
                <Icon name="x" size={16} aria-hidden />
              </Button>
            </Dialog.Close>
          </header>

          <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 py-5">
            {/* 1 · QUIÉN ES */}
            <section className="flex flex-col gap-2">
              <BlockTitle>{p.who_title}</BlockTitle>
              <SportRow sports={coach.sports} labels={coach.sportLabels} />
              {who.length > 0 && (
                <Text as="p" size="xs" tone="muted">
                  {who.join(' · ')}
                </Text>
              )}
            </section>

            {/* 2 · QUÉ VE DE TI Y SOBRE QUÉ — un solo bloque.
                Eran dos —los permisos por un lado, la temporada por otro— y esa
                separación ERA el error: cuatro permisos enseñados lejos de su ámbito se
                leen como universales. Ahora cada línea dice «en esto, ve esto», que es la
                única forma de que la frase sea verdad. */}
            <section className="flex flex-col gap-1.5">
              <BlockTitle>{p.scope_title}</BlockTitle>
              <AccessRow grants={coach.grants} t={t} />
              {scopes.map((scope) => (
                <Text key={scope.key} as="p" size="xs" tone="faint">
                  {scope.title} — {scope.hint}
                </Text>
              ))}
            </section>

            {/* 4 · QUÉ HA HECHO */}
            <section className="flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <BlockTitle>{p.activity_title}</BlockTitle>
                <Text as="p" size="xs" tone="faint">
                  {p.activity_subtitle}
                </Text>
              </div>

              {activityLoading ? (
                <AutoSkeleton variant="list" items={3} />
              ) : activityError ? (
                <div className="flex flex-col items-start gap-2 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] border-dashed px-4 py-4">
                  <Text as="p" size="sm" tone="muted">
                    {p.activity_error}
                  </Text>
                  <Button
                    eventId="planning.coaches.person.activity.retry"
                    variant="secondary"
                    size="sm"
                    onClick={onRetryActivity}
                  >
                    {t.retry}
                  </Button>
                </div>
              ) : entries.length === 0 ? (
                <NoRegistryHint name={coach.name} t={t} />
              ) : (
                <>
                  <ul className="flex flex-col gap-1.5">
                    {entries.map((entry) => (
                      <li key={entry.id}>
                        <ActivityRow
                          entry={entry}
                          health={isHealthRead(entry, coach)}
                          t={t}
                          now={now}
                        />
                      </li>
                    ))}
                  </ul>
                  {hasMore && (
                    <Text as="p" size="xs" tone="faint">
                      {interpolate(p.activity_more, { count: entries.length })}
                    </Text>
                  )}
                </>
              )}
            </section>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function BlockTitle({ children }: { children: React.ReactNode }) {
  return (
    <Text as="h3" size="xs" weight="semibold" tone="faint" className="uppercase tracking-wide">
      {children}
    </Text>
  );
}

/**
 * UNA ENTRADA DEL REGISTRO.
 *
 * La LECTURA se distingue de todo lo demás y no por capricho: las otras entradas son
 * ESCRITURAS —«tocó tu plan»— y ésta es «miró tu peso», que es la pregunta que hoy no
 * contesta nadie. Por eso la fila de una lectura cambia de fondo, lleva su propia chapa
 * y, cuando lo leído es salud, el escudo de categoría especial (RGPD art. 9): tiene que
 * poder encontrarse recorriendo la lista con el rabillo del ojo.
 *
 * `resourceHref` viaja en el contrato y NO se pinta como enlace todavía: es un camino
 * del servidor, sin locale, y un `<a href>` con él se saltaría el router de idioma. Hoy
 * llega `null` en todo lo que existe; cuando traiga destinos de verdad, la fila los
 * resolverá con los builders de `ROUTES` (B9).
 */
function ActivityRow({
  entry,
  health,
  t,
  now,
}: {
  entry: AuthoredChange;
  health: boolean;
  t: Dict;
  now: Date;
}) {
  const p = t.person_panel;
  const read = entry.action === 'access.read';
  const meta = [entry.seasonName, formatRelative(entry.atUtc, now)].filter(Boolean) as string[];
  // Quien actuó no siempre es la persona: el asistente programa y el sistema activa. Sin
  // decirlo, la ficha le atribuye a alguien algo que no hizo — el «yo no puse eso».
  const behalf =
    entry.actor.kind === 'siku'
      ? p.actor_siku
      : entry.actor.kind === 'system'
        ? p.actor_system
        : null;

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-[var(--radius-md)] px-3 py-2.5',
        read && 'bg-[color:var(--color-surface-inset)]',
      )}
    >
      <Icon
        name={health ? 'shield' : ACTION_ICON[entry.action]}
        size={14}
        aria-hidden
        className="mt-0.5"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <Text as="span" size="sm" weight="semibold" tone="strong">
            {actionLabel(entry.action, t)}
          </Text>
          <Text as="span" size="sm" tone="muted">
            {entry.resourceLabel}
          </Text>
        </div>
        {meta.length > 0 && (
          <Text as="p" size="xs" tone="faint">
            {meta.join(' · ')}
          </Text>
        )}
        {behalf && (
          <Text as="p" size="xs" tone="faint">
            {behalf}
          </Text>
        )}
      </div>
      {read && (
        <span className="flex shrink-0 flex-col items-end gap-1">
          <Text
            as="span"
            size="xs"
            weight="semibold"
            tone="muted"
            className="rounded-[var(--radius-sm)] border border-[color:var(--color-border-soft)] px-1.5 py-0.5 uppercase tracking-wide"
          >
            {p.read_flag}
          </Text>
          {health && (
            <Text as="span" size="xs" tone="faint" className="text-right">
              {t.matrix.health_flag}
            </Text>
          )}
        </span>
      )}
    </div>
  );
}

/**
 * SIN ENTRADAS NO SE DICE «SIN ACTIVIDAD».
 *
 * Diría que esa persona no ha hecho nada, y lo que pasa es otra cosa: las sesiones, las
 * versiones del plan y las métricas todavía no guardan autor (`docs/specs/
 * PERSONAL_Y_TEAMS_ANALISIS.md` §4). Es un hueco de MODELO, y el sitio donde se nota es
 * justo éste. Mentir aquí sería peor que dejar el bloque vacío.
 */
function NoRegistryHint({ name, t }: { name: string; t: Dict }) {
  const p = t.person_panel;
  return (
    <div className="flex flex-col gap-1 rounded-[var(--radius-lg)] border border-[color:var(--color-border)] border-dashed px-4 py-4">
      <Text as="p" size="sm" weight="semibold" tone="muted">
        {p.activity_empty_title}
      </Text>
      <Text as="p" size="xs" tone="faint" className="leading-relaxed">
        {interpolate(p.activity_empty_body, { name })}
      </Text>
    </div>
  );
}
