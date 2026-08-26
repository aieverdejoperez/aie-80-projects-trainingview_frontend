import { Button, Card, CardBody, Icon, Text } from '@/shared/ui';
import { BadgeIcon } from './badge-icon';

interface ChallengeHeroCardProps {
  title: string;
  description: string;
  progressPercentage: number;
  daysLeft: number;
  participantsCount: number;
  onJoin?: () => void;
  joined?: boolean;
}

export function ChallengeHeroCard({
  title,
  description,
  progressPercentage,
  daysLeft,
  participantsCount,
  onJoin,
  joined = false,
}: ChallengeHeroCardProps) {
  return (
    <Card className="overflow-hidden border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)] mb-6 bg-gradient-to-br from-[color:var(--color-surface)] to-[color:var(--color-planning-blue-soft)]">
      <CardBody className="gap-5 px-[color:var(--space-mobile-x)] py-6">
        <div className="flex justify-between items-start gap-4">
          <div className="flex flex-col gap-1 flex-1">
            <Text
              as="span"
              family="mono"
              size="xs"
              tone="faint"
              weight="semibold"
              className="uppercase tracking-widest text-[color:var(--color-planning-blue-ring)]"
            >
              Reto del Mes
            </Text>
            <Text
              as="h3"
              size="xl"
              weight="bold"
              tone="strong"
              className="tracking-tight leading-tight"
            >
              {title}
            </Text>
            <Text as="p" size="sm" tone="base" className="mt-1">
              {description}
            </Text>
          </div>
          <div className="shrink-0">
            <BadgeIcon iconName="star" level={1} size="md" />
          </div>
        </div>

        {/* Meter Bar */}
        <div className="flex flex-col gap-[color:var(--space-progress-hint)]">
          <div className="flex justify-between items-end">
            <Text as="span" size="sm" weight="semibold" tone="strong">
              Mi progreso
            </Text>
            <Text as="span" size="sm" tone="muted">
              {progressPercentage}%
            </Text>
          </div>
          <div className="h-[color:var(--size-meter-bar-h)] w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]">
            <div
              className="h-full rounded-full bg-[color:var(--color-planning-blue-ring)] transition-all duration-[color:var(--motion-duration-fast)]"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-[color:var(--color-border-soft)] pt-4 mt-2">
          <div className="flex gap-4">
            <div className="flex items-center gap-1.5 text-[color:var(--color-text-muted)]">
              <Icon name="time" size={16} />
              <Text as="span" size="xs" weight="medium">
                {daysLeft} días restantes
              </Text>
            </div>
            <div className="flex items-center gap-1.5 text-[color:var(--color-text-muted)]">
              <Icon name="group" size={16} />
              <Text as="span" size="xs" weight="medium">
                {participantsCount} unidos
              </Text>
            </div>
          </div>

          {joined ? (
            <Text as="span" size="sm" weight="bold" className="text-[color:var(--color-success)]">
              ¡Unido!
            </Text>
          ) : (
            <Button eventId="social.challenge.join" size="sm" onClick={onJoin}>
              Unirse al reto
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
