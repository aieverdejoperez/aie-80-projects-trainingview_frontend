// HTTP client wrapper. When NEXT_PUBLIC_MOCK_API=true, MSW intercepts at the
// browser network layer and the requests resolve against local JSON mocks.

import { refreshSession } from '@/lib/auth/refresh-session';
import { getAccessToken } from '@/lib/auth/session';
import ky from 'ky';
import { getApiBaseUrl } from './base-url';

function shouldSkipRefresh(request: Request): boolean {
  const url = new URL(request.url);
  // endsWith (no ===) para tolerar ambos transportes: en modo proxy el pathname
  // es /bff/api/v1/auth/login; en modo direct es /api/v1/auth/login. Ver base-url.ts.
  return [
    '/api/v1/auth/login',
    '/api/v1/auth/register',
    '/api/v1/auth/refresh',
    '/api/v1/auth/verify-email',
    '/api/v1/auth/resend-verification',
    '/api/v1/auth/forgot-password',
    '/api/v1/auth/reset-password',
    '/api/v1/backoffice/auth/login',
    '/api/v1/backoffice/auth/refresh',
    '/api/v1/backoffice/auth/logout',
    '/api/v1/backoffice/auth/2fa/verify',
    '/api/v1/backoffice/auth/recovery',
    '/api/v1/backoffice/me',
  ].some((path) => url.pathname.endsWith(path));
}

export const apiClient = ky.create({
  prefixUrl: getApiBaseUrl(),
  retry: 0,
  timeout: 10_000,
  credentials: 'include',
  hooks: {
    beforeRequest: [
      async (request) => {
        request.headers.set('X-TV-Client', 'frontend-web');

        const isAdminRoute =
          typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
        let accessToken = getAccessToken();

        if (isAdminRoute && !accessToken && !shouldSkipRefresh(request)) {
          await refreshSession().catch(() => false);
          accessToken = getAccessToken();
        }

        if (accessToken) {
          request.headers.set('Authorization', `Bearer ${accessToken}`);
        }
      },
    ],
    afterResponse: [
      async (request, options, response) => {
        if (
          response.status !== 401 ||
          request.headers.get('X-TV-Auth-Retry') === '1' ||
          shouldSkipRefresh(request)
        ) {
          return response;
        }

        const refreshed = await refreshSession();
        if (!refreshed) {
          return response;
        }

        const retryHeaders = new Headers(request.headers);
        retryHeaders.set('X-TV-Auth-Retry', '1');
        const retryRequest = new Request(request, { headers: retryHeaders });
        return apiClient(retryRequest, options);
      },
    ],
  },
});
