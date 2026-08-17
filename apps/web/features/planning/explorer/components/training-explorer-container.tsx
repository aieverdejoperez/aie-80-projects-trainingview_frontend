'use client';

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { usePathname, useSearchParams } from 'next/navigation';
import { useMemo } from 'react';
import {
  type TrainingReadScope,
  normalizeOwnerUserId,
  normalizeTrainingScope,
} from '../api/contracts/training-scope.contract';
import {
  useTrainingActivitiesQuery,
  useTrainingPlanificationsQuery,
  useTrainingSeasonsQuery,
} from '../api/queries';
import { TrainingExplorerView } from './training-explorer-view';
import {
  type ExplorerItem,
  type ExplorerResource,
  dedupeExplorerItems,
} from './training-explorer-view-props';

export function TrainingExplorerContainer() {
  const router = useLocalizedRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const resource = parseResource(params.get('resource'));
  const scope = normalizeTrainingScope(params.get('scope'));
  const ownerUserId = normalizeOwnerUserId(params.get('owner_user_id'));
  const queryParams = useMemo(() => ({ scope, ownerUserId }), [scope, ownerUserId]);
  const seasons = useTrainingSeasonsQuery(queryParams, resource === 'season');
  const planifications = useTrainingPlanificationsQuery(queryParams, resource === 'planification');
  const activities = useTrainingActivitiesQuery(queryParams, resource === 'activity');
  const query =
    resource === 'season' ? seasons : resource === 'planification' ? planifications : activities;
  const items =
    ((resource === 'season'
      ? seasons.data?.pages.flatMap((page) => page.items)
      : resource === 'planification'
        ? planifications.data?.pages.flatMap((page) => page.items)
        : activities.data?.pages.flatMap((page) => page.items)) as ExplorerItem[]) ?? [];
  const uniqueItems = dedupeExplorerItems(items);

  const updateFilters = (
    next: Partial<{ resource: ExplorerResource; scope: TrainingReadScope }>,
  ) => {
    const nextParams = new URLSearchParams(params.toString());
    nextParams.set('resource', next.resource ?? resource);
    nextParams.set('scope', next.scope ?? scope);
    router.push(`${pathname}?${nextParams.toString()}`);
  };

  const openItem = (item: ExplorerItem) => {
    const template =
      resource === 'season'
        ? ROUTES.app.training.seasons.byId()
        : resource === 'planification'
          ? ROUTES.app.training.planifications.byId()
          : ROUTES.app.training.activities.byId();
    const detailParams = new URLSearchParams(params.toString());
    detailParams.set('resource', resource);
    detailParams.set('scope', scope);
    router.push(buildTrainingDetailUrl(template, item.id, detailParams));
  };
  return (
    <TrainingExplorerView
      resource={resource}
      scope={scope}
      items={uniqueItems}
      loading={query.isPending}
      error={query.isError}
      hasNextPage={Boolean(query.hasNextPage)}
      onResourceChange={(value) => updateFilters({ resource: value })}
      onScopeChange={(value) => updateFilters({ scope: value })}
      onLoadMore={() => void query.fetchNextPage()}
      onRetry={() => void query.refetch()}
      onOpen={openItem}
    />
  );
}

function parseResource(value: string | null): ExplorerResource {
  return value === 'planification' || value === 'activity' ? value : 'season';
}

export function buildTrainingDetailUrl(
  template: string,
  id: string,
  params: URLSearchParams,
): string {
  return `${template.replace(/\[[^\]]+\]/, id)}?${params.toString()}`;
}
