import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

// TV-758 — Secure session gate para el panel admin.
//
// Por qué existe este route:
//   Antes del fix, el login escribía tv_admin_session desde JavaScript cliente
//   (document.cookie). Esa cookie era forgeable: cualquier atacante podía poner
//   { role: 'super_admin' } en la cookie y el middleware le dejaba pasar.
//   Este handler corre SERVER-SIDE (Node.js) y emite tv_admin_sid con HttpOnly,
//   que el JS de cliente NUNCA puede leer ni escribir. El middleware ahora gatea
//   sobre tv_admin_sid, no sobre tv_admin_session.
//
// Flujo seguro (POST):
//   1. El browser llama POST /api/admin/session (same-origin).
//   2. Este handler llama al BE internamente (ADMIN_API_INTERNAL_ORIGIN o
//      NEXT_PUBLIC_API_BASE_URL como fallback en dev).
//   3. BE devuelve { accessToken, sessionId, ... }.
//   4. Llamamos GET /backoffice/me con el Bearer para obtener rol + permisos.
//   5. Emitimos Set-Cookie: tv_admin_sid=<sessionId>; HttpOnly; SameSite=Lax.
//   6. Devolvemos { accessToken, accessTokenExpiresAt, me } al browser.
//
// DELETE: logout — borra tv_admin_sid + proxea logout al BE.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SID_COOKIE = 'tv_admin_sid';
const SID_MAX_AGE = 60 * 60 * 8; // 8h

function apiOrigin(): string {
  return (
    process.env.ADMIN_API_INTERNAL_ORIGIN ??
    process.env.NEXT_PUBLIC_API_BASE_URL ??
    ''
  ).replace(/\/api\/v1\/?$/, '');
}

const LoginBodySchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember_device: z.boolean().optional(),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { errorCode: 'bad_request', errorMessage: 'Invalid JSON' },
      { status: 400 },
    );
  }

  const parsed = LoginBodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { errorCode: 'bad_request', errorMessage: 'Invalid body' },
      { status: 400 },
    );
  }

  const origin = apiOrigin();
  if (!origin) {
    return NextResponse.json(
      { errorCode: 'misconfigured', errorMessage: 'API origin not configured' },
      { status: 500 },
    );
  }

  // 1. Login contra el BE (server-to-server).
  let loginRes: Response;
  try {
    loginRes = await fetch(`${origin}/api/v1/backoffice/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-TV-Client': 'bff-backoffice-session',
      },
      body: JSON.stringify(parsed.data),
    });
  } catch (err) {
    return NextResponse.json(
      { errorCode: 'upstream_unreachable', errorMessage: String(err) },
      { status: 502 },
    );
  }

  const loginData = (await loginRes.json().catch(() => null)) as Record<string, unknown> | null;
  if (!loginRes.ok || !loginData || 'errorCode' in loginData) {
    return NextResponse.json(
      loginData ?? { errorCode: 'login_failed', errorMessage: 'Login failed' },
      {
        status: loginRes.status,
      },
    );
  }

  const { accessToken, sessionId, accessTokenExpiresAt, refreshTokenExpiresAt } = loginData as {
    accessToken: string;
    sessionId: string;
    accessTokenExpiresAt: string;
    refreshTokenExpiresAt: string;
  };

  // 2. Emitir tv_admin_sid HttpOnly — gate del middleware, infalsificable desde JS.
  // Devolvemos exactamente el mismo shape que BackofficeAuthSessionResponseSchema
  // (userId, sessionId, accessToken, accessTokenExpiresAt, refreshTokenExpiresAt)
  // para que el Zod .strict() del contrato lo valide sin problemas.
  // El login form llama backofficeMeRequest() por su cuenta (mismo flujo que antes).
  const response = NextResponse.json({
    userId: loginData.userId,
    sessionId,
    accessToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
  });

  const secure = process.env.NODE_ENV === 'production';
  response.cookies.set(SID_COOKIE, sessionId, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SID_MAX_AGE,
    secure,
  });

  return response;
}

export async function DELETE(request: NextRequest) {
  const origin = apiOrigin();

  // Intenta logout en el BE si hay token en Authorization.
  if (origin) {
    const auth = request.headers.get('authorization');
    if (auth) {
      await fetch(`${origin}/api/v1/backoffice/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: auth,
          'X-TV-Client': 'bff-backoffice-session',
        },
      }).catch(() => undefined);
    }
  }

  const response = NextResponse.json({ ok: true });
  // Expirar tv_admin_sid — el middleware ya no deja pasar.
  response.cookies.set(SID_COOKIE, '', {
    httpOnly: true,
    maxAge: 0,
    path: '/',
  });
  return response;
}
