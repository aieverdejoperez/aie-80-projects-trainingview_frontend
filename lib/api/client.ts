// HTTP client wrapper. When NEXT_PUBLIC_MOCK_API=true, MSW intercepts at the
// browser network layer and the requests resolve against local JSON mocks.

import ky from 'ky';

export const apiClient = ky.create({
  prefixUrl: process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api',
  retry: 0,
  timeout: 10_000,
  hooks: {
    beforeRequest: [
      (request) => {
        request.headers.set('X-TV-Client', 'frontend-web');
      },
    ],
  },
});
