'use client';

// figma-frame: /feed
// feed-view.tsx — visual PURO del stream social (timeline). Recibe FeedViewProps;
// NO importa api/ runtime (B8, solo tipos del contrato). v0 estructura-antes-de-
// mockup: Laurent refina contra el contrato. Lista de cards (autor, kind, texto/
// resumen, like + comentar).

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { Text } from '@/shared/ui';
import type { FeedItem } from '../api/contracts/feed.contract';
import type { FeedViewProps } from './feed-view-props';

const KIND_LABEL: Record<FeedItem['kind'], string> = {
  activity: 'Actividad',
  achievement: 'Logro',
  post: 'Publicación',
};

const KIND_TONE: Record<FeedItem['kind'], 'primary' | 'success' | 'neutral'> = {
  activity: 'primary',
  achievement: 'success',
  post: 'neutral',
};

export function FeedView({
  items,
  loading,
  error,
  pendingLikeId,
  onLike,
  onComment,
}: FeedViewProps) {
  return (
    <div data-page-id="PAGE-R009-feed" data-figma-frame="R009" className="flex flex-col gap-6">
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
            Feed social
          </Text>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[length:var(--text-2xs,0.625rem)] font-medium text-[color:var(--color-text-strong)]">
            R009
          </span>
        </div>
        <Text as="h2" size="2xl" weight="semibold" tone="strong" className="tracking-tight">
          Feed Social
        </Text>
        <Text as="p" size="sm" tone="muted">
          Tu timeline de actividad. Sigue a atletas, comparte sesiones y reacciona a logros.
        </Text>
      </header>

      {loading ? (
        <FeedSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center">
          <Text as="p" size="sm" tone="muted">
            No se pudo cargar el feed. Reintenta en unos segundos.
          </Text>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center">
          <Text as="p" size="sm" tone="muted">
            Tu feed está vacío. Sigue a atletas para ver su actividad aquí.
          </Text>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li key={item.id}>
              <FeedCard
                item={item}
                liking={pendingLikeId === item.id}
                onLike={onLike}
                onComment={onComment}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// ── Card de item ─────────────────────────────────────────────────────────────

interface FeedCardProps {
  item: FeedItem;
  liking: boolean;
  onLike: FeedViewProps['onLike'];
  onComment: FeedViewProps['onComment'];
}

function FeedCard({ item, liking, onLike, onComment }: FeedCardProps) {
  return (
    <Card>
      <CardBody className="gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
            <Icon name="profile" size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <Text as="span" size="sm" weight="semibold" tone="strong" truncate className="block">
              {item.author.name}
            </Text>
          </div>
          <Pill tone={KIND_TONE[item.kind]} variant="outline">
            {KIND_LABEL[item.kind]}
          </Pill>
        </div>

        {item.text ? (
          <Text as="p" size="sm" tone="base">
            {item.text}
          </Text>
        ) : null}

        {item.activitySummary ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg bg-[color:var(--color-surface-muted)] px-3 py-2">
            <Text as="span" size="xs" weight="semibold" tone="strong">
              {item.activitySummary.sport}
            </Text>
            {typeof item.activitySummary.distanceM === 'number' ? (
              <Text as="span" size="xs" tone="muted">
                {(item.activitySummary.distanceM / 1000).toFixed(1)} km
              </Text>
            ) : null}
            {typeof item.activitySummary.durationMin === 'number' ? (
              <Text as="span" size="xs" tone="muted">
                {item.activitySummary.durationMin} min
              </Text>
            ) : null}
          </div>
        ) : null}

        <div className="flex items-center gap-2 pt-1">
          <Button
            eventId="feed.item.like"
            eventProps={{ itemId: item.id, kind: item.kind }}
            variant="ghost"
            size="sm"
            loading={liking}
            iconLeft={<Icon name="heart" size={16} />}
            onClick={() => onLike(item)}
          >
            {item.likeCount}
          </Button>
          <Button
            eventId="feed.item.comment"
            eventProps={{ itemId: item.id, kind: item.kind }}
            variant="ghost"
            size="sm"
            iconLeft={<Icon name="message" size={16} />}
            onClick={() => onComment(item)}
          >
            {item.commentCount}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

// ── Skeleton ─────────────────────────────────────────────────────────────────

function FeedSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[132px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
