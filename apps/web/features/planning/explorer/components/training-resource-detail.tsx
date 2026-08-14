'use client';

import { buildSeasonSlug, withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import type { NormalizedApiError } from '@/lib/api/api-error';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Card, CardBody, Pill, Text } from '@/shared/ui';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { getTrainingActivity } from '../api/contracts/activity-read.contract';
import { getTrainingPlanification } from '../api/contracts/planification-read.contract';
import { getTrainingSeason } from '../api/contracts/season-read.contract';
import { normalizeTrainingScope } from '../api/contracts/training-scope.contract';
import { shouldRetryTrainingQuery } from '../api/queries/training-resource.queries';
import { TRAINING_EXPLORER_DICTIONARIES } from './training-explorer-dictionary';
import type { ExplorerItem } from './training-explorer-view-props';

export function TrainingResourceDetail({
  resource,
  id,
}: { resource: 'season' | 'planification' | 'activity'; id: string }) {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const t = useDict(TRAINING_EXPLORER_DICTIONARIES);
  const scope = normalizeTrainingScope(searchParams.get('scope'));
  const query = useQuery<ExplorerItem>({
    queryKey: ['training-explorer', resource, 'detail', id, scope],
    queryFn: () =>
      resource === 'season'
        ? getTrainingSeason(id, scope)
        : resource === 'planification'
          ? getTrainingPlanification(id, scope)
          : getTrainingActivity(id, scope),
    retry: shouldRetryTrainingQuery,
  });
  const backParams = new URLSearchParams(searchParams.toString());
  backParams.set('resource', resource);
  backParams.set('scope', scope);
  const back = `${ROUTES.app.training.explore()}?${backParams.toString()}`;

  if (query.isPending) {
    return (
      <Text as="p" tone="muted">
        {t.loading}
      </Text>
    );
  }

  if (query.isError) {
    const error = query.error as NormalizedApiError;
    const status = error.status ?? (error as { response?: Response }).response?.status;
    const message =
      status === 404 || error.code === 'resource_not_found'
        ? t.unavailable
        : status === 401
          ? t.authenticationRequired
          : status === 400 || error.kind === 'validation'
            ? t.validationError
            : status === 409
              ? t.conflictError
              : t.error;
    return (
      <Card>
        <CardBody className="gap-3">
          <Text as="h1" size="lg" weight="semibold" tone="strong">
            {message}
          </Text>
          <Button
            eventId="app.training.explore.back"
            variant="secondary"
            size="sm"
            onClick={() => router.push(back)}
          >
            {t.back}
          </Button>
        </CardBody>
      </Card>
    );
  }

  const item = query.data;
  const managementPath =
    resource === 'season' && item.access_mode === 'owner'
      ? withSeasonSlug(ROUTES.app.season.bySeason(), buildSeasonSlug(item))
      : null;

  return (
    <div className="flex max-w-3xl flex-col gap-5">
      <Button
        eventId="app.training.explore.back"
        variant="link"
        size="sm"
        onClick={() => router.push(back)}
      >
        ← {t.back}
      </Button>
      <Card>
        <CardBody className="gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <Text as="p" size="xs" tone="faint" family="mono" className="uppercase">
                {t.resources[resource]}
              </Text>
              <Text as="h1" size="2xl" weight="semibold" tone="strong">
                {item.name}
              </Text>
            </div>
            {managementPath ? (
              <Button
                eventId="app.training.explore.open"
                variant="secondary"
                size="sm"
                onClick={() => router.push(managementPath)}
              >
                {t.manageSeason}
              </Button>
            ) : null}
            <Pill tone={item.access_mode === 'owner' ? 'primary' : 'neutral'} variant="outline">
              {item.access_mode === 'owner' ? t.own : t.public}
            </Pill>
          </div>
          {'summary' in item && item.summary ? (
            <Text as="p" tone="muted">
              {item.summary}
            </Text>
          ) : null}
          {'season_name' in item && item.season_name ? (
            <Text as="p" size="sm" tone="muted">
              {t.seasonPrefix}: {item.season_name}
            </Text>
          ) : null}
          {'cycles' in item && item.access_mode === 'public' ? (
            <Text as="p" size="sm" tone="muted">
              {t.noContext}
            </Text>
          ) : null}
          {'cycles' in item && item.cycles ? (
            <div className="flex flex-col gap-2">
              <Text as="h2" size="sm" weight="semibold" tone="strong">
                {t.publicStructure}
              </Text>
              {item.cycles.map((cycle) => (
                <div
                  key={`${cycle.name}-${cycle.start_date}`}
                  className="rounded-lg bg-[color:var(--color-surface-muted)] px-3 py-2 text-sm"
                >
                  {cycle.name} · {cycle.start_date} – {cycle.end_date}
                </div>
              ))}
            </div>
          ) : null}
        </CardBody>
      </Card>
    </div>
  );
}
