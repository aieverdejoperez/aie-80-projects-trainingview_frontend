'use client';

// figma-frame: /train-link/reviews
// reviews-view.tsx — visual PURO de train-link/reviews (reseñas a coaches). Recibe
// ReviewsViewProps; NO importa api/ (B8). v0 estructura-antes-de-mockup.

import { TRAIN_LINK_DICTIONARIES, tInterpolate } from '@/lib/i18n/dictionaries/train-link';
import { useDict } from '@/lib/i18n/provider';
import { Button, Card, CardBody, Icon, Text } from '@/shared/ui';
import type { Review } from '../api/contracts/reviews.contract';
import type { ReviewsViewProps } from './reviews-view-props';

function formatDate(isoUtc: string): string {
  return new Date(isoUtc).toLocaleDateString('es-ES', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function ReviewsView({ reviews, loading, error, creating, onCreate }: ReviewsViewProps) {
  const t = useDict(TRAIN_LINK_DICTIONARIES);
  return (
    <div data-page-id="PAGE-R040-reviews" data-figma-frame="R040" className="flex flex-col gap-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              {t.brand}
            </span>
            <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
              R040
            </span>
          </div>
          <Text as="h2" size="2xl" weight="semibold" tone="strong">
            {t.reviews.title}
          </Text>
          <Text size="sm" tone="muted">
            {t.reviews.subtitle}
          </Text>
        </div>
        <Button
          eventId="trainlink.reviews.create"
          size="sm"
          loading={creating}
          iconLeft={<Icon name="plus" size={16} />}
          onClick={onCreate}
        >
          {t.reviews.create}
        </Button>
      </header>

      {loading ? (
        <ReviewsSkeleton />
      ) : error ? (
        <EmptyBox>{t.reviews.error}</EmptyBox>
      ) : reviews.length === 0 ? (
        <EmptyBox>{t.reviews.empty}</EmptyBox>
      ) : (
        <ul className="flex flex-col gap-3">
          {reviews.map((review) => (
            <li key={review.id}>
              <ReviewItem review={review} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ReviewItem({ review }: { review: Review }) {
  return (
    <Card>
      <CardBody className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <Text as="span" weight="semibold" truncate className="text-base">
            {review.athleteName}
          </Text>
          <Text as="span" size="xs" tone="faint" className="shrink-0">
            {formatDate(review.createdAtUtc)}
          </Text>
        </div>
        <Stars rating={review.rating} />
        {review.comment ? (
          <Text size="sm" tone="muted">
            {review.comment}
          </Text>
        ) : null}
      </CardBody>
    </Card>
  );
}

function Stars({ rating }: { rating: number }) {
  const t = useDict(TRAIN_LINK_DICTIONARIES);
  return (
    <div
      className="flex items-center gap-0.5"
      aria-label={tInterpolate(t.reviews.stars_aria, { rating })}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon
          key={star}
          name="star"
          size={15}
          className={
            star <= rating
              ? 'text-[color:var(--color-text-strong)]'
              : 'text-[color:var(--color-text-faint)]'
          }
        />
      ))}
    </div>
  );
}

function EmptyBox({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
      {children}
    </div>
  );
}

function ReviewsSkeleton() {
  return (
    <ul className="flex flex-col gap-3">
      {[0, 1, 2].map((i) => (
        <li
          key={i}
          className="h-[96px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}
