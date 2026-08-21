'use client';

// figma-frame: /feed
// feed-view.tsx — visual PURO del stream social (timeline). Recibe FeedViewProps;
// NO importa api/ runtime (B8, solo tipos del contrato). v0 estructura-antes-de-
// mockup: Laurent refina contra el contrato. Lista de cards (autor, kind, texto/
// resumen, like + comentar).

import { Text } from '@/shared/ui';
import type { FeedViewProps } from './feed-view-props';
import { WorkoutPostCard } from './workout-post-card';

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
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.id}>
              <WorkoutPostCard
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
