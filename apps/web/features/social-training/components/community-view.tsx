'use client';

import type { IconName } from '@/components/ui/icon';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Card, CardBody, Icon, Text, WidgetVacio } from '@/shared/ui';
import type { TrainingChallenge } from '../challenges/api/contracts/challenges.contract';
import type { TrainingEvent } from '../events/api/contracts/events.contract';
import type { GamificationSummaryResponse } from '../gamification/api/contracts/gamification.contract';
import type { TrainingGroup } from '../groups/api/contracts/groups.contract';
import { BadgeIcon } from './badge-icon';
import { ChallengeHeroCard } from './challenge-hero-card';

interface CommunityViewProps {
  challenges: TrainingChallenge[];
  groups: TrainingGroup[];
  events: TrainingEvent[];
  gamification: GamificationSummaryResponse | null;
  loading: boolean;
  error: boolean;
  onJoinChallenge: (id: string) => void;
  onToggleGroup: (id: string, isMember: boolean) => void;
  onRsvpEvent: (id: string) => void;
  /** Reintenta la carga tras una averia. Antes el error no tenia salida ninguna. */
  onRetry: () => void;
}

export function CommunityView({
  challenges,
  groups,
  events,
  gamification,
  loading,
  error,
  onJoinChallenge,
  onToggleGroup,
  onRsvpEvent,
  onRetry,
}: CommunityViewProps) {
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <Text
          as="h1"
          size="2xl"
          weight="bold"
          tone="strong"
          family="display"
          className="tracking-tight"
        >
          Social
        </Text>
        <Text as="p" size="sm" tone="muted">
          Retos, grupos y quedadas. Competir es opcional: puedes salir de un reto cuando quieras y
          tu plan de entrenamiento no cambia.
        </Text>
      </header>

      {loading ? (
        <div className="flex flex-col gap-4">
          <div className="h-64 animate-pulse rounded-xl bg-[color:var(--color-surface-muted)]" />
          <div className="h-32 animate-pulse rounded-xl bg-[color:var(--color-surface-muted)]" />
        </div>
      ) : error ? (
        <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
          <WidgetVacio
            icono="alert-triangle"
            titulo="Esto no ha cargado"
            instruccion="No hemos podido traer los retos, los grupos ni las quedadas. No se ha perdido nada: vuelve a intentarlo."
            accion="Reintentar"
            onClick={onRetry}
          />
        </div>
      ) : (
        <>
          {/* SECCIÓN: GAMIFICACIÓN Y PERFIL */}
          {gamification && gamification.badges.length > 0 && (
            <section className="flex flex-col gap-4">
              <Text as="h3" size="lg" weight="semibold" tone="strong">
                Tu progreso · nivel {gamification.level}
              </Text>
              <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
                {gamification.badges.map((badge) => (
                  <div
                    key={badge.id}
                    className="snap-start shrink-0 flex flex-col items-center gap-2"
                  >
                    <BadgeIcon iconUrl={badge.iconUrl} nombre={badge.name} size="md" />
                    <Text as="span" size="xs" weight="medium" tone="strong">
                      {badge.name}
                    </Text>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SECCIÓN: RETOS */}
          {challenges.length === 0 ? (
            <SeccionVacia
              icono="trophy"
              rotulo="Retos activos"
              titulo="No hay ningun reto en marcha"
              instruccion="Un reto es una meta medible con fecha de fin: kilometros en un mes, desnivel acumulado, dias seguidos. Cuando haya alguno abierto aparecera aqui."
              accion="Ver todos los retos"
              href={ROUTES.app.socialTraining.challenges()}
            />
          ) : (
            <section>
              <Text as="h3" size="lg" weight="semibold" tone="strong" className="mb-4">
                Retos activos
              </Text>
              {challenges.map((challenge) => {
                const end = new Date(challenge.endAtUtc);
                const now = new Date();
                const daysLeft = Math.max(
                  0,
                  Math.ceil((end.getTime() - now.getTime()) / (1000 * 3600 * 24)),
                );
                return (
                  <ChallengeHeroCard
                    key={challenge.id}
                    title={challenge.name}
                    metric={challenge.metric}
                    goal={challenge.goal}
                    // `progress` viaja como `null` cuando el reto no lo informa. Antes se
                    // convertia en 0 con `challenge.joined && challenge.progress`, que
                    // ademas mentia dos veces: «0 %» no es «no se sabe», y un reto al que
                    // NO estas unido puede tener avance igualmente.
                    progress={challenge.progress ?? null}
                    unit={challenge.unit}
                    daysLeft={daysLeft}
                    participantsCount={challenge.participantCount}
                    joined={challenge.joined}
                    onJoin={() => onJoinChallenge(challenge.id)}
                  />
                );
              })}
            </section>
          )}

          {/* SECCIÓN: GRUPOS */}
          {groups.length === 0 ? (
            <SeccionVacia
              icono="group"
              rotulo="Grupos"
              titulo="Todavia no estas en ningun grupo"
              instruccion="Un grupo es gente que entrena parecido a ti: se comparten salidas, rutas y quedadas. Es la via mas rapida para que tu muro deje de estar en silencio."
              accion="Buscar grupos"
              href={ROUTES.app.socialTraining.groups()}
            />
          ) : (
            <section className="flex flex-col gap-4">
              <Text as="h3" size="lg" weight="semibold" tone="strong">
                Grupos
              </Text>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {groups.map((group) => (
                  <Card
                    key={group.id}
                    className="border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)]"
                  >
                    <CardBody className="gap-3 p-4">
                      <div className="flex justify-between items-start">
                        <div className="flex items-center gap-3">
                          <div className="h-12 w-12 rounded-lg bg-[color:var(--color-surface-muted)] overflow-hidden shrink-0">
                            {group.coverUrl ? (
                              <img
                                src={group.coverUrl}
                                alt={group.name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center text-[color:var(--color-text-muted)]">
                                <Icon name="group" size={24} />
                              </div>
                            )}
                          </div>
                          <div>
                            <Text as="h4" size="base" weight="semibold" tone="strong">
                              {group.name}
                            </Text>
                            <Text as="p" size="xs" tone="muted">
                              {group.memberCount} miembros
                            </Text>
                          </div>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        variant={group.isMember ? 'secondary' : 'primary'}
                        eventId="social.community.group.toggle"
                        className="mt-2 w-full"
                        onClick={() => onToggleGroup(group.id, group.isMember)}
                      >
                        {group.isMember ? 'Salir del grupo' : 'Unirse al grupo'}
                      </Button>
                    </CardBody>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {/* SECCIÓN: EVENTOS */}
          {events.length === 0 ? (
            <SeccionVacia
              icono="calendar"
              rotulo="Quedadas"
              instruccion="Cuando alguien organice una salida, una carrera o un entreno en grupo, lo veras aqui con su fecha y quien se ha apuntado."
              titulo="No hay ninguna quedada prevista"
              accion="Ver quedadas"
              href={ROUTES.app.socialTraining.events()}
            />
          ) : (
            <section className="flex flex-col gap-4">
              <Text as="h3" size="lg" weight="semibold" tone="strong">
                Próximas quedadas
              </Text>
              <div className="flex flex-col gap-3">
                {events.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-4 rounded-xl bg-[color:var(--color-surface-muted)] border border-[color:var(--color-border-soft)]"
                  >
                    <div className="flex flex-col">
                      <Text as="h4" size="sm" weight="semibold" tone="strong">
                        {event.name}
                      </Text>
                      <Text as="span" size="xs" tone="muted">
                        {new Date(event.startAtUtc).toLocaleDateString()} •{' '}
                        {event.location || 'Online'}
                      </Text>
                    </div>
                    <Button
                      size="sm"
                      variant={event.attending ? 'primary' : 'secondary'}
                      eventId="social.community.event.rsvp"
                      onClick={() => onRsvpEvent(event.id)}
                    >
                      {event.attending ? 'Asistiré' : 'Apuntarse'}
                    </Button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}

// ── Seccion vacia ────────────────────────────────────────────────────────────
//
// El rotulo se MANTIENE aunque no haya nada dentro: es lo que hace que alguien que entra
// el primer dia se entere de que existen retos, grupos y quedadas. Antes las tres
// secciones se evaporaban y la pagina quedaba en blanco.

function SeccionVacia({
  icono,
  rotulo,
  titulo,
  instruccion,
  accion,
  href,
}: {
  icono: IconName;
  rotulo: string;
  titulo: string;
  instruccion: string;
  accion: string;
  href: string;
}) {
  return (
    <section className="flex flex-col gap-4">
      <Text as="h3" size="lg" weight="semibold" tone="strong">
        {rotulo}
      </Text>
      <div className="rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-6">
        <WidgetVacio
          icono={icono}
          titulo={titulo}
          instruccion={instruccion}
          accion={accion}
          href={href}
        />
      </div>
    </section>
  );
}
