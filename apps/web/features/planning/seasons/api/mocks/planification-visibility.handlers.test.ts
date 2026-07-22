import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { setSeasonVisibility } from './_seasons-store';

const server = setupServer();

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { planificationVisibilityHandlers } = await import('./planification-visibility.handlers');
  server.use(...planificationVisibilityHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('planification visibility MSW handlers', () => {
  it('starts inheriting the season visibility', async () => {
    const response = await fetch('http://localhost/api/v1/planification/plan-sample-1/visibility');
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      planification_id: 'plan-sample-1',
      configured_is_public: null,
      effective_is_public: false,
    });
  });

  it('reflects a season visibility change while the planning remains inherited', async () => {
    setSeasonVisibility('sample-1', true);

    const response = await fetch('http://localhost/api/v1/planification/plan-sample-1/visibility');
    expect(await response.json()).toMatchObject({
      configured_is_public: null,
      effective_is_public: true,
    });

    setSeasonVisibility('sample-1', false);
  });

  it('keeps an explicit override independent from the season', async () => {
    const response = await fetch('http://localhost/api/v1/planification/plan-sample-1/visibility', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ is_public: true }),
    });
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      configured_is_public: true,
      effective_is_public: true,
    });

    setSeasonVisibility('sample-1', false);
    const afterSeasonChange = await fetch(
      'http://localhost/api/v1/planification/plan-sample-1/visibility',
    );
    expect(await afterSeasonChange.json()).toMatchObject({
      configured_is_public: true,
      effective_is_public: true,
    });

    const restoreInheritance = await fetch(
      'http://localhost/api/v1/planification/plan-sample-1/visibility',
      {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ is_public: null }),
      },
    );
    expect(await restoreInheritance.json()).toMatchObject({
      configured_is_public: null,
      effective_is_public: false,
    });
  });
});
