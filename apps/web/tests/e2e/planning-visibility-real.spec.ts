import { expect, request as playwrightRequest, test } from '@playwright/test';

const apiBaseUrl = process.env.E2E_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
const userAToken = process.env.E2E_USER_A_TOKEN;
const userBToken = process.env.E2E_USER_B_TOKEN;
const userAActivityId = process.env.E2E_USER_A_ACTIVITY_ID;
const userBActivityId = process.env.E2E_USER_B_ACTIVITY_ID;
const userASeasonId = process.env.E2E_USER_A_SEASON_ID;
const userBSeasonId = process.env.E2E_USER_B_SEASON_ID;
const userAPlanificationId = process.env.E2E_USER_A_PLANIFICATION_ID;

const configuredForRealApi =
  process.env.E2E_REAL_API === 'true' &&
  Boolean(apiBaseUrl && userAToken && userBToken && userAActivityId && userBActivityId);
const configuredForVisibilityReview =
  process.env.E2E_REAL_API === 'true' &&
  Boolean(
    apiBaseUrl &&
      userAToken &&
      userBToken &&
      userASeasonId &&
      userBSeasonId &&
      userAPlanificationId,
  );

test.describe('Planning visibility · real API authorization/isolation', () => {
  test.skip(!configuredForRealApi, 'Requires two real user tokens and two private activity IDs');

  test('each user can read its own activity but not the other user activity', async () => {
    const userA = await playwrightRequest.newContext({
      baseURL: apiBaseUrl,
      extraHTTPHeaders: { Authorization: `Bearer ${userAToken}` },
    });
    const userB = await playwrightRequest.newContext({
      baseURL: apiBaseUrl,
      extraHTTPHeaders: { Authorization: `Bearer ${userBToken}` },
    });

    try {
      const [ownA, ownB, crossA, crossB] = await Promise.all([
        userA.get(`/activity/${userAActivityId}/visibility`),
        userB.get(`/activity/${userBActivityId}/visibility`),
        userA.get(`/activity/${userBActivityId}/visibility`),
        userB.get(`/activity/${userAActivityId}/visibility`),
      ]);

      expect(ownA.ok()).toBe(true);
      expect(ownB.ok()).toBe(true);
      expect([403, 404]).toContain(crossA.status());
      expect([403, 404]).toContain(crossB.status());
    } finally {
      await userA.dispose();
      await userB.dispose();
    }
  });

  test.skip(
    !configuredForVisibilityReview,
    'Requires two real user tokens and two private season IDs',
  );

  test('reviews only the owner season and planning branch and rejects stale reset safely', async () => {
    const userA = await playwrightRequest.newContext({
      baseURL: apiBaseUrl,
      extraHTTPHeaders: { Authorization: `Bearer ${userAToken}` },
    });
    const userB = await playwrightRequest.newContext({
      baseURL: apiBaseUrl,
      extraHTTPHeaders: { Authorization: `Bearer ${userBToken}` },
    });

    try {
      const ownSeason = await userA.get(
        `/season/${userASeasonId}/visibility/review?is_public=true`,
      );
      const ownPlanification = await userA.get(
        `/planification/${userAPlanificationId}/visibility/review?is_public=true`,
      );
      const foreignSeason = await userA.get(
        `/season/${userBSeasonId}/visibility/review?is_public=true`,
      );
      const missingSeason = await userA.get(
        '/season/00000000-0000-0000-0000-000000000000/visibility/review?is_public=true',
      );

      expect(ownSeason.status()).toBe(200);
      expect(ownPlanification.status()).toBe(200);
      expect(foreignSeason.status()).toBe(404);
      expect(missingSeason.status()).toBe(404);

      const seasonReview = await ownSeason.json();
      const planificationReview = await ownPlanification.json();
      expect(typeof seasonReview.review_token).toBe('string');
      expect(seasonReview.planifications).toEqual(expect.any(Array));
      expect(typeof planificationReview.review_token).toBe('string');
      expect(planificationReview.planifications).toHaveLength(1);
      expect(planificationReview.planifications[0].planification_id).toBe(userAPlanificationId);

      const staleReset = await userA.post(`/season/${userASeasonId}/visibility/reset`, {
        data: {
          is_public: true,
          review_token: 'stale-token-from-another-review',
          reset_descendants: true,
        },
      });
      expect(staleReset.status()).toBe(409);
    } finally {
      await userA.dispose();
      await userB.dispose();
    }
  });
});
