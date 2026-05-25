import { NextResponse } from 'next/server';

// /logout — server-side cookie clear + redirect to Landing.
// Called from: AvatarMenu "Cerrar sesión", external triggers (bundle antiguo).

export function GET(request: Request) {
  const url = new URL('/', request.url);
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
