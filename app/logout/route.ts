import { NextResponse } from 'next/server';

// /logout — server-side cookie clear + redirect to Landing.
// Called from: AvatarMenu "Cerrar sesión", external triggers (bundle antiguo).

export function GET(request: Request) {
  const url = new URL('/', request.url);
  url.searchParams.set('logout', '1');
  const response = NextResponse.redirect(url);
  response.cookies.set('tv_mock_auth', 'false', {
    path: '/',
    sameSite: 'lax',
    httpOnly: false,
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export const POST = GET;
