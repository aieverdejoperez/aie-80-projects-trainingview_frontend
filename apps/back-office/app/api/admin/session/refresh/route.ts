import { type NextRequest, NextResponse } from 'next/server';
import {
  applyAdminSidCookie,
  applyUpstreamAuthCookies,
  buildBackofficeAuthCookieHeader,
  expireBackofficeAuthCookies,
} from '../_lib/upstream-auth-cookies';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

function apiOrigin(): string {
  return (
    process.env.ADMIN_API_INTERNAL_ORIGIN ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    ''
  ).replace(/\/api\/v1\/?$/, '');
}

export async function POST(request: NextRequest) {
  const origin = apiOrigin();
  const cookieHeader = buildBackofficeAuthCookieHeader(request);

  if (!origin || !cookieHeader) {
    const response = NextResponse.json({ errorCode: 'unauthorized' }, { status: 401 });
    expireBackofficeAuthCookies(response);
    return response;
  }

  let refreshRes: Response;
  try {
    refreshRes = await fetch(`${origin}/api/v1/backoffice/auth/refresh`, {
      method: 'POST',
      headers: {
        Cookie: cookieHeader,
        'X-TV-Client': 'bff-backoffice-session-refresh',
      },
    });
  } catch (error) {
    return NextResponse.json(
      { errorCode: 'upstream_unreachable', errorMessage: String(error) },
      { status: 502 },
    );
  }

  const payload = (await refreshRes.json().catch(() => null)) as {
    accessToken?: string;
    sessionId?: string;
  } | null;

  if (!refreshRes.ok || !payload?.accessToken || !payload.sessionId) {
    const response = NextResponse.json(payload ?? { errorCode: 'unauthorized' }, {
      status: refreshRes.status || 401,
    });
    expireBackofficeAuthCookies(response);
    return response;
  }

  const response = NextResponse.json(payload);
  applyUpstreamAuthCookies(response, refreshRes);
  applyAdminSidCookie(response, payload.sessionId);
  return response;
}
