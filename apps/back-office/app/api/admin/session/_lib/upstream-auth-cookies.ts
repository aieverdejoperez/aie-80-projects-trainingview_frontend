import type { NextRequest, NextResponse } from 'next/server';

const BACKOFFICE_REFRESH_COOKIE_PATH = '/';
const REFRESH_COOKIE = 'tv_refresh_token';
const SESSION_COOKIE = 'tv_session_id';
const SID_COOKIE = 'tv_admin_sid';
const SID_MAX_AGE = 60 * 60 * 8;

type UpstreamCookie = {
  name: string;
  value: string;
  expires?: Date;
};

function splitSetCookieHeader(header: string): string[] {
  return header.split(/,(?=\s*[^;=]+=[^;]+)/g).map((part) => part.trim());
}

function parseSetCookie(setCookie: string): UpstreamCookie | null {
  const [pair, ...attributes] = setCookie.split(';').map((part) => part.trim());
  if (!pair) return null;
  const separator = pair.indexOf('=');
  if (separator <= 0) return null;

  const name = pair.slice(0, separator);
  const value = pair.slice(separator + 1);
  const expiresAttr = attributes.find((attr) => /^expires=/i.test(attr));
  const expiresValue = expiresAttr?.slice(expiresAttr.indexOf('=') + 1);
  const expires = expiresValue ? new Date(expiresValue) : undefined;

  return {
    name,
    value,
    expires: expires && !Number.isNaN(expires.getTime()) ? expires : undefined,
  };
}

function getUpstreamSetCookies(response: Response): string[] {
  const nextHeaders = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  if (typeof nextHeaders.getSetCookie === 'function') {
    return nextHeaders.getSetCookie();
  }

  const combined = response.headers.get('set-cookie');
  return combined ? splitSetCookieHeader(combined) : [];
}

export function applyUpstreamAuthCookies(response: NextResponse, upstream: Response): void {
  const secure = process.env.NODE_ENV === 'production';

  for (const rawCookie of getUpstreamSetCookies(upstream)) {
    const parsed = parseSetCookie(rawCookie);
    if (!parsed) continue;

    if (parsed.name !== REFRESH_COOKIE && parsed.name !== SESSION_COOKIE) {
      continue;
    }

    response.cookies.set(parsed.name, parsed.value, {
      httpOnly: true,
      sameSite: 'lax',
      path: BACKOFFICE_REFRESH_COOKIE_PATH,
      secure,
      expires: parsed.expires,
    });
  }
}

export function expireBackofficeAuthCookies(response: NextResponse): void {
  for (const name of [REFRESH_COOKIE, SESSION_COOKIE, SID_COOKIE]) {
    response.cookies.set(name, '', {
      httpOnly: true,
      sameSite: 'lax',
      path: name === SID_COOKIE ? '/' : BACKOFFICE_REFRESH_COOKIE_PATH,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 0,
    });
  }
}

export function applyAdminSidCookie(response: NextResponse, sessionId: string): void {
  response.cookies.set(SID_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SID_MAX_AGE,
    secure: process.env.NODE_ENV === 'production',
  });
}

export function buildBackofficeAuthCookieHeader(request: NextRequest): string | null {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;
  const sessionId = request.cookies.get(SESSION_COOKIE)?.value;
  if (!refreshToken || !sessionId) {
    return null;
  }

  return `${REFRESH_COOKIE}=${refreshToken}; ${SESSION_COOKIE}=${sessionId}`;
}
