'use client';

// figma-frame: /training/explore

import { useDict } from '@/lib/i18n/provider';
import { useTrack } from '@/shared/analytics';
import { Button, Card, CardBody, Pill, Text } from '@/shared/ui';
import type { TrainingReadScope } from '../api/contracts/training-scope.contract';
import { TRAINING_EXPLORER_DICTIONARIES } from './training-explorer-dictionary';
import type {
  ExplorerItem,
  ExplorerResource,
  TrainingExplorerViewProps,
} from './training-explorer-view-props';

const resourceLabels: Record<ExplorerResource, string> = {
  season: 'Temporadas',
  planification: 'Planificaciones',
  activity: 'Actividades',
};

const scopeLabels: Record<TrainingReadScope, string> = {
  own: 'Mis registros',
  public: 'Públicos',
  all: 'Todos',
};

export function TrainingExplorerView({
  resource,
  scope,
  items,
  loading,
  error,
  hasNextPage,
  onResourceChange,
  onScopeChange,
  onLoadMore,
  onRetry,
  onOpen,
}: TrainingExplorerViewProps) {
  const t = useDict(TRAINING_EXPLORER_DICTIONARIES);
  const track = useTrack();
  const resourceLabels = t.resources;
  const scopeLabels = t.scopes;

  return (
    <div data-page-id="training-explorer" className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <Text
          as="span"
          family="mono"
          size="xs"
          weight="semibold"
          tone="faint"
          className="uppercase tracking-widest"
        >
          {t.training}
        </Text>
        <Text as="h1" family="display" size="3xl" weight="semibold" tone="strong">
          {t.title}
        </Text>
        <Text as="p" size="sm" tone="muted">
          {t.description}
        </Text>
      </header>

      <div className="flex flex-col gap-3" aria-label={t.filters.explorer}>
        <div className="flex flex-wrap gap-2" role="tablist" aria-label={t.filters.resource}>
          {(Object.keys(resourceLabels) as ExplorerResource[]).map((value) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={resource === value}
              onClick={() => {
                track('app.training.explore.resource_change', { resource: value });
                onResourceChange(value);
              }}
              className={`rounded-full border px-4 py-2 text-sm ${resource === value ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] font-semibold' : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)]'}`}
            >
              {resourceLabels[value]}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t.filters.scope}>
          {(Object.keys(scopeLabels) as TrainingReadScope[]).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={scope === value}
              onClick={() => {
                track('app.training.explore.scope_change', { scope: value });
                onScopeChange(value);
              }}
              className={`rounded-md border px-3 py-1.5 text-sm ${scope === value ? 'border-[color:var(--color-border-strong)] bg-[color:var(--color-surface-muted)] font-medium' : 'border-transparent text-[color:var(--color-text-muted)]'}`}
            >
              {scopeLabels[value]}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <ExplorerSkeleton />
      ) : error ? (
        <EmptyState text={t.error} actionLabel={t.retry} onAction={onRetry} />
      ) : items.length === 0 ? (
        <EmptyState
          text={
            scope === 'public'
              ? 'No hay registros públicos disponibles.'
              : 'No hay registros para este alcance.'
          }
        />
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => (
              <li key={item.id}>
                <ExplorerCard
                  item={item}
                  onOpen={onOpen}
                  ownLabel={t.own}
                  publicLabel={t.public}
                  viewDetailLabel={t.viewDetail}
                  trainingLabel={t.training}
                  noContextLabel={t.noContext}
                />
              </li>
            ))}
          </ul>
          {hasNextPage ? (
            <div className="flex justify-center">
              <Button
                eventId="app.training.explore.load_more"
                variant="secondary"
                size="sm"
                onClick={onLoadMore}
              >
                Cargar más
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function ExplorerCard({
  item,
  onOpen,
  ownLabel,
  publicLabel,
  viewDetailLabel,
  trainingLabel,
  noContextLabel,
}: {
  item: ExplorerItem;
  onOpen: (item: ExplorerItem) => void;
  ownLabel: string;
  publicLabel: string;
  viewDetailLabel: string;
  trainingLabel: string;
  noContextLabel: string;
}) {
  const title = item.name;
  const kind = 'sport' in item ? item.sport : trainingLabel;
  return (
    <Card className="h-full">
      <CardBody className="gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Text as="h2" size="sm" weight="semibold" tone="strong" truncate>
              {title}
            </Text>
            <Text as="p" size="xs" tone="muted">
              {kind}
            </Text>
          </div>
          <Pill tone={item.access_mode === 'owner' ? 'primary' : 'neutral'} variant="outline">
            {item.access_mode === 'owner' ? ownLabel : publicLabel}
          </Pill>
        </div>
        {'cycles' in item && item.access_mode === 'public' ? (
          <Text as="p" size="xs" tone="muted">
            {noContextLabel}
          </Text>
        ) : null}
        {'summary' in item && item.summary ? (
          <Text as="p" size="xs" tone="muted" className="line-clamp-2">
            {item.summary}
          </Text>
        ) : null}
        <div className="mt-auto flex justify-end">
          <Button
            eventId="app.training.explore.open"
            variant="secondary"
            size="sm"
            onClick={() => onOpen(item)}
          >
            {viewDetailLabel}
          </Button>
        </div>
      </CardBody>
    </Card>
  );
}

function EmptyState({
  text,
  actionLabel,
  onAction,
}: { text: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-[color:var(--color-border)] px-6 py-12 text-center">
      <Text as="p" size="sm" tone="muted">
        {text}
      </Text>
      {actionLabel && onAction ? (
        <Button
          eventId="app.training.explore.retry"
          variant="secondary"
          size="sm"
          onClick={onAction}
        >
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
function ExplorerSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      {[1, 2, 3, 4, 5, 6].map((value) => (
        <div
          key={value}
          className="h-40 animate-pulse rounded-xl bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </div>
  );
}
