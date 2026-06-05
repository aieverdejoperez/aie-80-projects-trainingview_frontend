// MSW handlers — user-profile.
// Cubre el endpoint PUT /users/me/profile (ver features/user-profile/api/contracts/).
// El backend real expone PUT (no PATCH) — ver frontend/CLAUDE.md §8.

import { http, HttpResponse } from 'msw';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

export const userProfileHandlers = [
  // PUT /users/me/profile → 200. La fn del contrato devuelve void; basta un 200 JSON.
  http.put(`${API}/users/me/profile`, () => HttpResponse.json({ ok: true })),
];
