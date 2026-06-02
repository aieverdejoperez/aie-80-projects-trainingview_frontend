import { NextResponse } from 'next/server';

// /logout — server-side cookie clear + redirect to Landing.
// Called from: AvatarMenu "Cerrar sesión", external triggers (bundle antiguo).

function resolveOrigin(request: Request): string {
  // Detrás de Railway / proxy: `request.url` puede llevar el host interno (localhost:PORT).
  // Reconstruimos desde x-forwarded-* (estándar) o host header como fallback.
  const headers = request.headers;
  const forwardedHost = headers.get('x-forwarded-host') ?? headers.get('host');
  const forwardedProto =
    headers.get('x-forwarded-proto') ?? (process.env.NODE_ENV === 'production' ? 'https' : 'http');
  if (forwardedHost) return `${forwardedProto}://${forwardedHost}`;
  return new URL(request.url).origin;
}

export function GET(request: Request) {
  const origin = resolveOrigin(request);
  const url = new URL('/', origin);
  url.searchParams.set('logout', '1');
  const response = NextResponse.redirect(url);
  // SECURITY (TV-543/C3): httpOnly + secure. Audit 2026-05-21.
  response.cookies.set('tv_mock_auth', 'false', {
    path: '/',
    sameSite: 'lax',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export const POST = GET;
