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
  // `tv_session` es una PISTA DE ROUTING, no un boundary de seguridad: se setea
  // httpOnly:false para que el login del cliente (`setSessionFlag`) pueda
  // activarla y desactivarla. La autorización real va en el Bearer token + el
  // backend. (Revierte el httpOnly de TV-543/C3 para este gate por
  // incompatibilidad con el login cliente; ver comentario en middleware.ts.)
  response.cookies.set('tv_session', 'false', {
    path: '/',
    sameSite: 'lax',
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}

export const POST = GET;
