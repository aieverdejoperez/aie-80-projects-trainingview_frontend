import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

import {
  findSeason,
  getPlan,
  listPlans,
  setPlanVisibility,
  setSeasonVisibility,
} from './_seasons-store';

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

function plansFor(id: string) {
  const plan = getPlan(id);
  return plan ? [plan] : listPlans(id);
}

function activityState(planificationId: string, index: number): ExceptionState | null {
  const activityId = `${planificationId}-activity-${index}`;
  if (clearedActivityStore.has(activityId)) return null;
  if (activityVisibilityStore.has(activityId)) return activityVisibilityStore.get(activityId)!;
  return index === 2 ? 'unresolved' : index === 0 ? 'public' : 'private';
}

function planificationReview(planification: ReturnType<typeof getPlan>) {
  if (!planification) return null;
  const activities = [0, 1, 2]
    .map((index) => {
      const state = activityState(planification.id, index);
      return state
        ? {
            activity_id: `${planification.id}-activity-${index}`,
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
    planification_id: planification.id,
    name: String(planification.name ?? 'Planificación'),
    counts,
    activities,
  };
}

function reviewResponse(id: string, isPublic: boolean) {
  const planifications = plansFor(id)
    .map((planification) => planificationReview(planification))
    .filter((planification): planification is NonNullable<typeof planification> =>
      Boolean(planification),
    );
  return {
    review_token: reviewToken(id, isPublic),
    target_is_public: isPublic,
    counts: planifications.reduce(
      (total, planification) => ({
        public_count: total.public_count + planification.counts.public_count,
        private_count: total.private_count + planification.counts.private_count,
        unresolved_count: total.unresolved_count + planification.counts.unresolved_count,
      }),
      { public_count: 0, private_count: 0, unresolved_count: 0 },
    ),
    planifications,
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

function resetActivities(planificationId: string) {
  for (let index = 0; index < 3; index += 1) {
    const activityId = `${planificationId}-activity-${index}`;
    if (activityState(planificationId, index) === 'unresolved') continue;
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
      for (const planification of listPlans(seasonId)) {
        setPlanVisibility(planification.id, null);
        resetActivities(planification.id);
      }
    }
    return HttpResponse.json(reviewResponse(seasonId, parsed.isPublic));
  }),
  http.get(
    `${API_BASE_URL}/planification/:planificationId/visibility/review`,
    ({ params, request }) => {
      const planificationId = String(params.planificationId);
      if (!getPlan(planificationId)) {
        return HttpResponse.json({ message: 'Planification not found' }, { status: 404 });
      }
      const isPublic = new URL(request.url).searchParams.get('is_public') === 'true';
      return HttpResponse.json(reviewResponse(planificationId, isPublic));
    },
  ),
  http.post(
    `${API_BASE_URL}/planification/:planificationId/visibility/reset`,
    async ({ params, request }) => {
      const planificationId = String(params.planificationId);
      const parsed = parseResetRequest((await request.json()) as ResetRequest);
      if (!getPlan(planificationId) || !parsed) {
        return HttpResponse.json({ message: 'Invalid reset request' }, { status: 400 });
      }
      if (parsed.reviewToken !== reviewToken(planificationId, parsed.isPublic)) {
        return HttpResponse.json({ message: 'Review is stale' }, { status: 409 });
      }
      setPlanVisibility(planificationId, parsed.isPublic);
      if (parsed.resetDescendants) resetActivities(planificationId);
      return HttpResponse.json(reviewResponse(planificationId, parsed.isPublic));
    },
  ),
];
