import { setupServer } from 'msw/node';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { setPlanVisibility } from '../../../seasons/api/mocks/_seasons-store';
import { setSeasonVisibility } from '../../../seasons/api/mocks/_seasons-store';

const server = setupServer();

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const [
    { activityVisibilityHandlers },
    { seasonVisibilityHandlers },
    { planificationVisibilityHandlers },
  ] = await Promise.all([
    import('./activity-visibility.handlers'),
    import('../../../seasons/api/mocks/season-visibility.handlers'),
    import('../../../seasons/api/mocks/planification-visibility.handlers'),
  ]);
  server.use(
    ...activityVisibilityHandlers,
    ...seasonVisibilityHandlers,
    ...planificationVisibilityHandlers,
  );
  server.listen({ onUnhandledRequest: 'error' });
});

beforeEach(() => {
  setSeasonVisibility('sample-1', false);
  setPlanVisibility('plan-sample-1', null);
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

const get = (id: string) => fetch(`http://localhost/api/v1/activity/${id}/visibility`);
const put = (id: string, value: boolean | null) =>
  fetch(`http://localhost/api/v1/activity/${id}/visibility`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ is_public: value }),
  });

describe('activity visibility MSW', () => {
  it('propagates a season change to inherited activities', async () => {
    expect((await (await get('8f3a1c2e-4b5d-4e6f-9a0b-1c2d3e4f5a6b')).json()).resolved_from).toBe(
      'season',
    );
    setSeasonVisibility('sample-1', true);
    expect(await (await get('8f3a1c2e-4b5d-4e6f-9a0b-1c2d3e4f5a6b')).json()).toMatchObject({
      effective_is_public: true,
      resolved_from: 'season',
    });
  });

  it('resolves SessionPlan before season and propagates planning changes', async () => {
    setSeasonVisibility('sample-1', true);
    setPlanVisibility('plan-sample-1', false);
    expect(await (await get('1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d')).json()).toMatchObject({
      effective_is_public: false,
      resolved_from: 'planification',
    });
    setPlanVisibility('plan-sample-1', true);
    expect(await (await get('1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d')).json()).toMatchObject({
      effective_is_public: true,
      resolved_from: 'planification',
    });
  });

  it('changes one activity without modifying its parents', async () => {
    setSeasonVisibility('sample-1', false);
    setPlanVisibility('plan-sample-1', true);
    expect(await (await put('activity-explicit', false)).json()).toMatchObject({
      configured_is_public: false,
      effective_is_public: false,
      resolved_from: 'activity',
    });
    expect(await (await get('1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d')).json()).toMatchObject({
      effective_is_public: true,
      resolved_from: 'planification',
    });
    expect(await (await put('activity-explicit', null)).json()).toMatchObject({
      configured_is_public: null,
      effective_is_public: true,
      resolved_from: 'planification',
    });
  });

  it('returns safe_default and rejects publishing an inconsistent context with 409', async () => {
    expect(await (await get('activity-safe-default')).json()).toMatchObject({
      effective_is_public: false,
      resolved_from: 'safe_default',
    });
    expect((await put('activity-safe-default', true)).status).toBe(409);
    expect(await (await put('activity-safe-default', false)).json()).toMatchObject({
      effective_is_public: false,
      resolved_from: 'safe_default',
    });
  });

  it('returns the same 404 contract for unknown activities and rejects invalid payloads', async () => {
    expect((await get('unknown-activity')).status).toBe(404);
    expect((await put('unknown-activity', true)).status).toBe(404);
    const invalid = await fetch('http://localhost/api/v1/activity/activity-explicit/visibility', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ is_public: 'yes' }),
    });
    expect(invalid.status).toBe(400);
  });
});
