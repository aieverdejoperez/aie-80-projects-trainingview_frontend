import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

import { findSeason, setSeasonVisibility } from './_seasons-store';

const API_BASE_URL = getApiBaseUrl();
type ExceptionState = 'public' | 'private' | 'unresolved';
type ResetRequest = {
  is_public?: unknown;
  review_token?: unknown;
  reset_descendants?: unknown;
};

const activityVisibilityStore = new Map<string, ExceptionState>();
const clearedActivityStore = new Set<string>();

function reviewToken(id: string, isPublic: boolean) {
  return `visibility-review:${id}:${isPublic ? 'public' : 'private'}`;
}

function activityState(seasonId: string, index: number): ExceptionState | null {
  const activityId = `${seasonId}-activity-${index}`;
  if (clearedActivityStore.has(activityId)) return null;
  if (activityVisibilityStore.has(activityId)) return activityVisibilityStore.get(activityId)!;
  return index === 2 ? 'unresolved' : index === 0 ? 'public' : 'private';
}

function reviewResponse(seasonId: string, isPublic: boolean) {
  const activities = [0, 1, 2]
    .map((index) => {
      const state = activityState(seasonId, index);
      return state
        ? {
            activity_id: `${seasonId}-activity-${index}`,
            name: `Actividad ${index + 1}`,
            state,
          }
        : null;
    })
    .filter((activity): activity is NonNullable<typeof activity> => Boolean(activity));

  const counts = {
    public_count: activities.filter((activity) => activity.state === 'public').length,
    private_count: activities.filter((activity) => activity.state === 'private').length,
    unresolved_count: activities.filter((activity) => activity.state === 'unresolved').length,
  };

  return {
    review_token: reviewToken(seasonId, isPublic),
    target_is_public: isPublic,
    counts,
    activities,
  };
}

function parseResetRequest(body: ResetRequest | undefined) {
  if (
    typeof body?.is_public !== 'boolean' ||
    typeof body.review_token !== 'string' ||
    typeof body.reset_descendants !== 'boolean'
  ) {
    return null;
  }
  return {
    isPublic: body.is_public,
    reviewToken: body.review_token,
    resetDescendants: body.reset_descendants,
  };
}

function resetActivities(seasonId: string) {
  for (let index = 0; index < 3; index += 1) {
    const activityId = `${seasonId}-activity-${index}`;
    if (activityState(seasonId, index) === 'unresolved') continue;
    activityVisibilityStore.delete(activityId);
    clearedActivityStore.add(activityId);
  }
}

export const visibilityReviewHandlers = [
  http.get(`${API_BASE_URL}/season/:seasonId/visibility/review`, ({ params, request }) => {
    const seasonId = String(params.seasonId);
    if (!findSeason(seasonId)) {
      return HttpResponse.json({ message: 'Season not found' }, { status: 404 });
    }
    const isPublic = new URL(request.url).searchParams.get('is_public') === 'true';
    return HttpResponse.json(reviewResponse(seasonId, isPublic));
  }),
  http.post(`${API_BASE_URL}/season/:seasonId/visibility/reset`, async ({ params, request }) => {
    const seasonId = String(params.seasonId);
    const parsed = parseResetRequest((await request.json()) as ResetRequest);
    if (!findSeason(seasonId) || !parsed) {
      return HttpResponse.json({ message: 'Invalid reset request' }, { status: 400 });
    }
    if (parsed.reviewToken !== reviewToken(seasonId, parsed.isPublic)) {
      return HttpResponse.json({ message: 'Review is stale' }, { status: 409 });
    }
    setSeasonVisibility(seasonId, parsed.isPublic);
    if (parsed.resetDescendants) {
      resetActivities(seasonId);
    }
    return HttpResponse.json(reviewResponse(seasonId, parsed.isPublic));
  }),
];
