import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { seasonVisibilityHandlers } = await import('./season-visibility.handlers');
  server.use(...seasonVisibilityHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('season visibility MSW handlers', () => {
  it('initializes an existing season as private', async () => {
    const response = await fetch('http://localhost/api/v1/season/sample-1/visibility');
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      season_id: 'sample-1',
      is_public: false,
    });
  });
});
