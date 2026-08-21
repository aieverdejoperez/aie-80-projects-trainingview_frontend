'use client';

import { Button, Card, CardBody, Icon, Text } from '@/shared/ui';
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
}: CommunityViewProps) {
  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <Text
            as="span"
            family="mono"
            size="xs"
            tone="faint"
            weight="semibold"
            className="uppercase tracking-widest"
          >
            Comunidad
          </Text>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[length:var(--text-2xs,0.625rem)] font-medium text-[color:var(--color-text-strong)]">
            R024
          </span>
        </div>
        <Text as="h2" size="2xl" weight="semibold" tone="strong" className="tracking-tight">
          Mi Tribu
        </Text>
        <Text as="p" size="sm" tone="muted">
          Retos, grupos y leaderboards de tu comunidad.
        </Text>
      </header>

      {loading ? (
        <div className="flex flex-col gap-4">
          <div className="h-64 animate-pulse rounded-xl bg-[color:var(--color-surface-muted)]" />
          <div className="h-32 animate-pulse rounded-xl bg-[color:var(--color-surface-muted)]" />
        </div>
      ) : error ? (
        <Text as="p" tone="muted">
          No se pudieron cargar los datos de la comunidad.
        </Text>
      ) : (
        <>
          {/* SECCIÓN: GAMIFICACIÓN Y PERFIL */}
          {gamification && (
            <section className="flex flex-col gap-4">
              <Text as="h3" size="lg" weight="semibold" tone="strong">
                Mi Progreso Nivel {gamification.level}
              </Text>
              <div className="flex gap-4 overflow-x-auto pb-4 snap-x">
                {gamification.badges.map((badge) => (
                  <div
                    key={badge.id}
                    className="snap-start shrink-0 flex flex-col items-center gap-2"
                  >
                    <BadgeIcon
                      iconName="star"
                      level={((gamification.level % 5) + 1) as 1 | 2 | 3 | 4 | 5}
                      size="md"
                    />
                    <Text as="span" size="xs" weight="medium" tone="strong">
                      {badge.name}
                    </Text>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* SECCIÓN: RETOS */}
          {challenges.length > 0 && (
            <section>
              <Text as="h3" size="lg" weight="semibold" tone="strong" className="mb-4">
                Retos Activos
              </Text>
              {challenges.map((challenge) => {
                const end = new Date(challenge.endAtUtc);
                const now = new Date();
                const daysLeft = Math.max(
                  0,
                  Math.ceil((end.getTime() - now.getTime()) / (1000 * 3600 * 24)),
                );
                const progressPct =
                  challenge.joined && challenge.progress
                    ? Math.min(100, Math.round((challenge.progress / challenge.goal) * 100))
                    : 0;

                return (
                  <ChallengeHeroCard
                    key={challenge.id}
                    title={challenge.name}
                    description={`Completa ${challenge.goal} ${challenge.unit} para ganar la insignia.`}
                    progressPercentage={progressPct}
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
          {groups.length > 0 && (
            <section className="flex flex-col gap-4">
              <Text as="h3" size="lg" weight="semibold" tone="strong">
                Grupos y Locker Rooms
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
          {events.length > 0 && (
            <section className="flex flex-col gap-4">
              <Text as="h3" size="lg" weight="semibold" tone="strong">
                Próximos Eventos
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



