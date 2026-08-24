import { Button, Card, CardBody, Icon, Text } from '@/shared/ui';
import type { FeedItem } from '../api/contracts/feed.contract';

const KIND_LABEL: Record<FeedItem['kind'], string> = {
  activity: 'Entrenamiento',
  achievement: 'Nuevo Logro',
  post: 'Publicación',
};

interface WorkoutPostCardProps {
  item: FeedItem;
  liking: boolean;
  onLike: (item: FeedItem) => void;
  onComment: (item: FeedItem) => void;
}

export function WorkoutPostCard({ item, liking, onLike, onComment }: WorkoutPostCardProps) {
  return (
    <Card className="overflow-hidden border-none shadow-sm ring-1 ring-[color:var(--color-border-soft)] mb-4">
      <CardBody className="gap-4 px-[color:var(--space-mobile-x)] py-5">
        {/* Header: Autor y Timestamp */}
        <div className="flex items-center gap-3">
          <div className="relative flex h-[color:var(--size-social)] w-[color:var(--size-social)] shrink-0 items-center justify-center rounded-[color:var(--radius-pill)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] ring-2 ring-[color:var(--color-planning-blue-soft)]">
            {item.author.avatarUrl ? (
              <img
                src={item.author.avatarUrl}
                alt={item.author.name}
                className="h-full w-full rounded-[color:var(--radius-pill)] object-cover"
              />
            ) : (
              <Icon name="profile" size={20} />
            )}
          </div>
          <div className="min-w-0 flex-1 flex flex-col">
            <Text
              as="span"
              family="display"
              size="base"
              weight="bold"
              tone="strong"
              truncate
              className="block tracking-tight"
            >
              {item.author.name}
            </Text>
            <Text
              as="span"
              family="display"
              size="xs"
              tone="muted"
              className="block uppercase tracking-[color:var(--text-caption-tight-letter-spacing)]"
            >
              {KIND_LABEL[item.kind]} • {new Date(item.createdAtUtc).toLocaleDateString()}
            </Text>
          </div>
          {item.kind === 'achievement' && (
            <span className="flex h-8 w-8 items-center justify-center rounded-[color:var(--radius-pill)] bg-[color:var(--color-warning-soft)] text-[color:var(--color-warning)]">
              <Icon name="star" size={16} />
            </span>
          )}
        </div>

        {/* Content: Texto y Resumen de Actividad */}
        {item.text ? (
          <Text
            as="p"
            size="base"
            tone="strong"
            className="leading-[color:var(--text-body-line-height)]"
          >
            {item.text}
          </Text>
        ) : null}

        {item.activitySummary ? (
          <div className="mt-2 flex flex-col gap-2 rounded-xl bg-[color:var(--color-surface-muted)] p-4">
            <Text
              as="span"
              family="display"
              size="lg"
              weight="bold"
              tone="strong"
              className="tracking-tight"
            >
              {item.activitySummary.sport}
            </Text>
            <div className="mt-1 flex flex-wrap items-center gap-x-6 gap-y-2">
              {typeof item.activitySummary.distanceM === 'number' ? (
                <div className="flex flex-col">
                  <Text as="span" size="sm" tone="muted" weight="medium">
                    Distancia
                  </Text>
                  <Text as="span" size="base" weight="bold" tone="strong">
                    {(item.activitySummary.distanceM / 1000).toFixed(1)}{' '}
                    <span className="text-[color:var(--color-text-muted)] text-sm font-normal">
                      km
                    </span>
                  </Text>
                </div>
              ) : null}
              {typeof item.activitySummary.durationMin === 'number' ? (
                <div className="flex flex-col">
                  <Text as="span" size="sm" tone="muted" weight="medium">
                    Tiempo
                  </Text>
                  <Text as="span" size="base" weight="bold" tone="strong">
                    {item.activitySummary.durationMin}{' '}
                    <span className="text-[color:var(--color-text-muted)] text-sm font-normal">
                      min
                    </span>
                  </Text>
                </div>
              ) : null}
            </div>
          </div>
        ) : null}

        {/* Action Bar */}
        <div className="mt-2 flex items-center gap-2 border-t border-[color:var(--color-border-soft)] pt-3">
          <Button
            eventId="feed.item.like"
            eventProps={{ itemId: item.id, kind: item.kind }}
            variant="ghost"
            size="sm"
            loading={liking}
            iconLeft={
              <Icon
                name="flame"
                size={18}
                className={item.likedByMe ? 'fill-current' : undefined}
              />
            }
            onClick={() => onLike(item)}
            className={`flex-1 transition-all duration-[color:var(--motion-duration-fast)] ease-[color:var(--motion-ease)] ${item.likedByMe ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]' : ''}`}
          >
            <span className="font-bold">{item.likeCount}</span>
            <span className="ml-1 text-[color:var(--color-text-muted)] font-normal">
              Fist bumps
            </span>
          </Button>
          <Button
            eventId="feed.item.comment"
            eventProps={{ itemId: item.id, kind: item.kind }}
            variant="ghost"
            size="sm"
            iconLeft={<Icon name="message" size={18} />}
            onClick={() => onComment(item)}
            className="flex-1 transition-all duration-[color:var(--motion-duration-fast)] ease-[color:var(--motion-ease)]"
          >
            <span className="font-bold">{item.commentCount}</span>
            <span className="ml-1 text-[color:var(--color-text-muted)] font-normal">Comments</span>
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}
