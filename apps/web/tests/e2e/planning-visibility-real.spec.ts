import { expect, request as playwrightRequest, test } from '@playwright/test';

const apiBaseUrl = process.env.E2E_API_BASE_URL ?? process.env.NEXT_PUBLIC_API_BASE_URL;
const userAToken = process.env.E2E_USER_A_TOKEN;
const userBToken = process.env.E2E_USER_B_TOKEN;
const userAActivityId = process.env.E2E_USER_A_ACTIVITY_ID;
const userBActivityId = process.env.E2E_USER_B_ACTIVITY_ID;

const configuredForRealApi =
  process.env.E2E_REAL_API === 'true' &&
  Boolean(apiBaseUrl && userAToken && userBToken && userAActivityId && userBActivityId);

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
});
