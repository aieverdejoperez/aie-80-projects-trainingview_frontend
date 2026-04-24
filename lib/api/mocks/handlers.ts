// MSW handlers — map endpoints to JSON fixtures.
// Each fixture carries its MOCK-id for traceability to registry.json.

import { http, HttpResponse } from 'msw';
import loginSuccess from './fixtures/auth/login-success.json';
import currentUser from './fixtures/auth/current-user.json';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const handlers = [
  // MOCK-auth-login-success — happy path. Any valid-format email + non-empty pwd resolves.
  http.post(`${API}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    if (!body?.email || !body?.password) {
      return HttpResponse.json({ error: 'invalid_credentials' }, { status: 400 });
    }
    return HttpResponse.json({
      ...loginSuccess,
      user: { ...loginSuccess.user, email: body.email },
    });
  }),

  // MOCK-auth-logout-success
  http.post(`${API}/auth/logout`, () => HttpResponse.json({ ok: true })),

  // MOCK-auth-current-user
  http.get(`${API}/auth/me`, () => HttpResponse.json(currentUser)),
];
