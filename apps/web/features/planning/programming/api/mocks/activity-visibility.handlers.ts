import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import {
  findSeason,
  getPlan,
  getPlanVisibility,
  getSeasonVisibility,
} from '../../../seasons/api/mocks/_seasons-store';
import activityVisibilityFx from './fixtures/activity-visibility.json';
import programmingViewFx from './fixtures/programming-view.json';

const API = getApiBaseUrl();
type Origin = 'activity' | 'planification' | 'season' | 'safe_default';
type ActivityRecord = {
  activity_id: string;
  owner_id: string;
  season_id: string;
  session_plan_id: string | null;
  is_public_override: boolean | null;
};

type ActivityVisibilityOverride = { configuredIsPublic: boolean };
const records = new Map<string, ActivityRecord>();
for (const record of activityVisibilityFx.activities as ActivityRecord[])
  records.set(record.activity_id, record);
for (const event of programmingViewFx as Array<{
  eventId: string;
  sourceModule?: string;
}>) {
  if (event.sourceModule === 'TrainingSession' && !records.has(event.eventId)) {
    records.set(event.eventId, {
      activity_id: event.eventId,
      owner_id: 'ath_001',
      season_id: 'sample-1',
      session_plan_id: null,
      is_public_override: null,
    });
  }
}

export const activityVisibilityOverrides = new Map<string, ActivityVisibilityOverride>();
for (const record of records.values()) {
  if (record.is_public_override !== null) {
    activityVisibilityOverrides.set(record.activity_id, {
      configuredIsPublic: record.is_public_override,
    });
  }
}

export type ActivityVisibilityContext = {
  activityId: string;
  seasonId: string;
  sessionPlanId: string | null;
  reason?: 'missing_season' | 'owner_mismatch' | 'missing_session_plan_chain' | 'season_mismatch';
};

export const activityVisibilityParents = new Map<string, ActivityVisibilityContext>(
  [...records.values()].map((record) => [
    record.activity_id,
    {
      activityId: record.activity_id,
      seasonId: record.season_id,
      sessionPlanId: record.session_plan_id,
    },
  ]),
);

function contextFor(activityId: string): ActivityVisibilityContext | undefined {
  const record = records.get(activityId);
  if (!record) return undefined;
  const context = activityVisibilityParents.get(activityId)!;
  const season = findSeason(record.season_id);
  if (!season) return { ...context, reason: 'missing_season' };
  if (season.athlete_id !== record.owner_id) return { ...context, reason: 'owner_mismatch' };
  if (!record.session_plan_id) return context;
  const plan = getPlan(record.session_plan_id);
  if (!plan || !findSeason(plan.season_id))
    return { ...context, reason: 'missing_session_plan_chain' };
  if (plan.season_id !== record.season_id) return { ...context, reason: 'season_mismatch' };
  return context;
}

function resolve(activityId: string) {
  const context = contextFor(activityId);
  if (!context) return undefined;
  const configuredIsPublic =
    activityVisibilityOverrides.get(activityId)?.configuredIsPublic ?? null;
  if (context.reason)
    return {
      configuredIsPublic,
      effectiveIsPublic: false,
      resolvedFrom: 'safe_default' as Origin,
    };
  if (configuredIsPublic !== null)
    return {
      configuredIsPublic,
      effectiveIsPublic: configuredIsPublic,
      resolvedFrom: 'activity' as Origin,
    };
  const planOverride = context.sessionPlanId ? getPlanVisibility(context.sessionPlanId) : null;
  if (planOverride !== null && planOverride !== undefined) {
    return {
      configuredIsPublic,
      effectiveIsPublic: planOverride,
      resolvedFrom: 'planification' as Origin,
    };
  }
  return {
    configuredIsPublic,
    effectiveIsPublic: getSeasonVisibility(context.seasonId) ?? false,
    resolvedFrom: 'season' as Origin,
  };
}

function wire(activityId: string, result: NonNullable<ReturnType<typeof resolve>>) {
  return {
    activity_id: activityId,
    configured_is_public: result.configuredIsPublic,
    effective_is_public: result.effectiveIsPublic,
    resolved_from: result.resolvedFrom,
  };
}

export const activityVisibilityHandlers = [
  http.get(`${API}/activity/:activityId/visibility`, ({ params }) => {
    const activityId = String(params.activityId);
    const result = resolve(activityId);
    return result
      ? HttpResponse.json(wire(activityId, result))
      : HttpResponse.json({ errorCode: 'activity_not_found' }, { status: 404 });
  }),
  http.put(`${API}/activity/:activityId/visibility`, async ({ params, request }) => {
    const activityId = String(params.activityId);
    const body = (await request.json()) as { is_public?: unknown };
    if (body.is_public !== null && typeof body.is_public !== 'boolean') {
      return HttpResponse.json({ errorCode: 'visibility_invalid' }, { status: 400 });
    }
    const current = resolve(activityId);
    if (!current) return HttpResponse.json({ errorCode: 'activity_not_found' }, { status: 404 });
    const context = contextFor(activityId)!;
    if (context.reason && body.is_public === true) {
      return HttpResponse.json(
        { errorCode: 'activity_visibility_context_invalid' },
        { status: 409 },
      );
    }
    if (body.is_public === null) activityVisibilityOverrides.delete(activityId);
    else
      activityVisibilityOverrides.set(activityId, {
        configuredIsPublic: body.is_public,
      });
    return HttpResponse.json(wire(activityId, resolve(activityId)!));
  }),
];
