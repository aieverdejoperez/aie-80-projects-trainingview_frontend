import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

const API = getApiBaseUrl();

type Override = {
  configuredIsPublic: boolean | null;
  effectiveIsPublic: boolean;
  resolvedFrom: 'activity' | 'planification' | 'season' | 'safe_default';
};
export const activityVisibilityOverrides = new Map<string, Override>();

type ActivityVisibilityParents = {
  seasonIsPublic: boolean;
  planificationIsPublic?: boolean;
  contextInvalidReason?:
    | 'missing_season'
    | 'owner_mismatch'
    | 'missing_session_plan_chain'
    | 'season_mismatch';
};
export const activityVisibilityParents = new Map<string, ActivityVisibilityParents>();

function response(activityId: string): {
  activity_id: string;
  configured_is_public: boolean | null;
  effective_is_public: boolean;
  resolved_from: Override['resolvedFrom'];
} {
  const override = activityVisibilityOverrides.get(activityId);
  const parents =
    activityVisibilityParents.get(activityId) ??
    (activityId === 'inconsistent-context'
      ? { seasonIsPublic: false, contextInvalidReason: 'missing_season' as const }
      : { seasonIsPublic: false });
  const contextInvalid = parents.contextInvalidReason !== undefined;
  const configuredIsPublic = override?.configuredIsPublic ?? null;
  if (contextInvalid) {
    return {
      activity_id: activityId,
      configured_is_public: configuredIsPublic,
      effective_is_public: false,
      resolved_from: 'safe_default',
    };
  }
  if (configuredIsPublic !== null) {
    return {
      activity_id: activityId,
      configured_is_public: configuredIsPublic,
      effective_is_public: configuredIsPublic,
      resolved_from: 'activity',
    };
  }
  if (parents.planificationIsPublic !== undefined) {
    return {
      activity_id: activityId,
      configured_is_public: null,
      effective_is_public: parents.planificationIsPublic,
      resolved_from: 'planification',
    };
  }
  return {
    activity_id: activityId,
    configured_is_public: null,
    effective_is_public: parents.seasonIsPublic,
    resolved_from: 'season',
  };
}
export const activityVisibilityHandlers = [
  http.get(`${API}/activity/:activityId/visibility`, ({ params }) =>
    HttpResponse.json(response(params.activityId as string)),
  ),
  http.put(`${API}/activity/:activityId/visibility`, async ({ params, request }) => {
    const activityId = params.activityId as string;
    const body = (await request.json()) as { is_public?: boolean | null };
    if (
      activityId === 'inconsistent-context' ||
      activityVisibilityParents.get(activityId)?.contextInvalidReason
    ) {
      return HttpResponse.json(
        { detail: 'Contexto de visibilidad inconsistente' },
        { status: 409 },
      );
    }
    if (typeof body.is_public !== 'boolean' && body.is_public !== null) {
      return HttpResponse.json({ detail: 'is_public inválido' }, { status: 400 });
    }
    const parent = response(activityId);
    const next = {
      configuredIsPublic: body.is_public ?? null,
      effectiveIsPublic: body.is_public ?? parent.effective_is_public,
      resolvedFrom: body.is_public === null ? parent.resolved_from : ('activity' as const),
    };
    activityVisibilityOverrides.set(activityId, next);
    return HttpResponse.json(response(activityId));
  }),
];
