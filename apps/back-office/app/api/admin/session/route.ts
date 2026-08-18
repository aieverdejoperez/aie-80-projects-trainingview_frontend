import { type NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import {
  applyAdminSidCookie,
  applyUpstreamAuthCookies,
  expireBackofficeAuthCookies,
} from './_lib/upstream-auth-cookies';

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
  remember: z.boolean().optional(),
});

const MagicLinkVerifyBodySchema = z.object({
  token: z.string().min(1),
});

const TwoFactorVerifyBodySchema = z.object({
  challenge: z.string().min(8),
  code: z.string().regex(/^\d{6}$/),
});

const TwoFactorRecoveryBodySchema = z.object({
  challenge: z.string().min(8),
  recovery_code: z.string().min(8),
});

const SsoCallbackBodySchema = z.object({
  provider: z.literal('google'),
  code: z.string().min(4),
  state: z.string().min(4),
  intent: z.literal('login'),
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

  const origin = apiOrigin();
  if (!origin) {
    return NextResponse.json(
      { errorCode: 'misconfigured', errorMessage: 'API origin not configured' },
      { status: 500 },
    );
  }

  const loginParsed = LoginBodySchema.safeParse(body);
  if (loginParsed.success) {
    return proxyLogin(origin, loginParsed.data);
  }

  const magicLinkParsed = MagicLinkVerifyBodySchema.safeParse(body);
  if (magicLinkParsed.success) {
    return proxyMagicLinkVerify(origin, magicLinkParsed.data.token);
  }

  const ssoParsed = SsoCallbackBodySchema.safeParse(body);
  if (ssoParsed.success) {
    return proxySsoCallback(origin, ssoParsed.data);
  }
  const twoFactorParsed = TwoFactorVerifyBodySchema.safeParse(body);
  if (twoFactorParsed.success) {
    return proxyTwoFactorVerify(origin, twoFactorParsed.data);
  }
  const recoveryParsed = TwoFactorRecoveryBodySchema.safeParse(body);
  if (recoveryParsed.success) {
    return proxyTwoFactorRecovery(origin, recoveryParsed.data);
  }

  return NextResponse.json(
    { errorCode: 'bad_request', errorMessage: 'Invalid body' },
    { status: 400 },
  );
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
  expireBackofficeAuthCookies(response);
  return response;
}

async function proxyLogin(
  origin: string,
  body: { email: string; password: string; remember?: boolean },
) {
  let loginRes: Response;
  try {
    loginRes = await fetch(`${origin}/api/v1/backoffice/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-TV-Client': 'bff-backoffice-session',
      },
      body: JSON.stringify(body),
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

  // El login puede ser válido, pero quedar pendiente de 2FA. En ese caso
  // todavía no existe una sesión/token para emitir: conservamos el challenge
  // y dejamos que el frontend redirija a /login/2fa.
  if ('requires_2fa' in loginData && loginData.requires_2fa === true) {
    return NextResponse.json(loginData, { status: loginRes.status });
  }

  const { accessToken, sessionId, accessTokenExpiresAt, refreshTokenExpiresAt } = loginData as {
    accessToken: string;
    sessionId: string;
    accessTokenExpiresAt: string;
    refreshTokenExpiresAt: string;
  };

  const response = NextResponse.json({
    userId: loginData.userId,
    sessionId,
    accessToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
  });

  applyUpstreamAuthCookies(response, loginRes);
  applyAdminSidCookie(response, sessionId);

  return response;
}

async function proxyTwoFactorVerify(origin: string, body: { challenge: string; code: string }) {
  let verifyRes: Response;
  try {
    verifyRes = await fetch(`${origin}/api/v1/backoffice/auth/2fa/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-TV-Client': 'bff-backoffice-session',
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    return NextResponse.json(
      { errorCode: 'upstream_unreachable', errorMessage: String(err) },
      { status: 502 },
    );
  }

  const verifyData = (await verifyRes.json().catch(() => null)) as Record<string, unknown> | null;
  if (!verifyRes.ok || !verifyData) {
    return NextResponse.json(
      verifyData ?? {
        errorCode: 'two_factor_verify_failed',
        errorMessage: 'Verification failed',
      },
      { status: verifyRes.status },
    );
  }

  const response = NextResponse.json(verifyData);
  applyUpstreamAuthCookies(response, verifyRes);

  const sessionId = extractSessionIdFromSetCookie(verifyRes);
  if (sessionId) {
    applyAdminSidCookie(response, sessionId);
  }

  return response;
}

async function proxyTwoFactorRecovery(
  origin: string,
  body: { challenge: string; recovery_code: string },
) {
  let recoveryRes: Response;
  try {
    recoveryRes = await fetch(`${origin}/api/v1/backoffice/auth/2fa/recovery`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-TV-Client': 'bff-backoffice-session',
      },
      body: JSON.stringify({
        challenge_token: body.challenge,
        recovery_code: body.recovery_code,
      }),
    });
  } catch {
    return NextResponse.json(
      {
        errorCode: 'upstream_unreachable',
        errorMessage: 'No se pudo validar el código de recuperación.',
      },
      { status: 502 },
    );
  }

  const recoveryData = (await recoveryRes.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (!recoveryRes.ok || !recoveryData) {
    return NextResponse.json(
      recoveryData ?? {
        ok: false,
        code: 'recovery_code_invalid',
        message: 'El código de recuperación no es válido.',
      },
      { status: recoveryRes.status },
    );
  }

  const response = NextResponse.json(recoveryData);
  applyUpstreamAuthCookies(response, recoveryRes);
  const sessionId = extractSessionIdFromSetCookie(recoveryRes);
  if (sessionId) {
    applyAdminSidCookie(response, sessionId);
  }
  return response;
}
async function proxyMagicLinkVerify(origin: string, token: string) {
  let verifyRes: Response;
  try {
    verifyRes = await fetch(`${origin}/api/v1/backoffice/auth/magic-link/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-TV-Client': 'bff-backoffice-session',
      },
      body: JSON.stringify({ token }),
    });
  } catch (err) {
    return NextResponse.json(
      { errorCode: 'upstream_unreachable', errorMessage: String(err) },
      { status: 502 },
    );
  }

  const verifyData = (await verifyRes.json().catch(() => null)) as Record<string, unknown> | null;
  if (!verifyRes.ok || !verifyData) {
    return NextResponse.json(
      verifyData ?? {
        errorCode: 'magic_link_verify_failed',
        errorMessage: 'Verification failed',
      },
      { status: verifyRes.status },
    );
  }

  if ('requires_2fa' in verifyData || 'requires2fa' in verifyData) {
    return NextResponse.json(verifyData, { status: 200 });
  }

  const { accessToken, sessionId, accessTokenExpiresAt, refreshTokenExpiresAt } = verifyData as {
    accessToken: string;
    sessionId: string;
    accessTokenExpiresAt: string;
    refreshTokenExpiresAt: string;
  };

  const response = NextResponse.json({
    userId: verifyData.userId,
    sessionId,
    accessToken,
    accessTokenExpiresAt,
    refreshTokenExpiresAt,
  });

  applyUpstreamAuthCookies(response, verifyRes);
  applyAdminSidCookie(response, sessionId);

  return response;
}

function extractSessionIdFromSetCookie(response: Response): string | null {
  const nextHeaders = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const rawCookies =
    typeof nextHeaders.getSetCookie === 'function'
      ? nextHeaders.getSetCookie()
      : splitSetCookieHeader(response.headers.get('set-cookie') ?? '');

  for (const rawCookie of rawCookies) {
    const parsed = parseSetCookie(rawCookie);
    if (parsed?.name === 'tv_session_id') {
      return parsed.value;
    }
  }

  return null;
}

function splitSetCookieHeader(header: string): string[] {
  return header
    .split(/,(?=\s*[^;=]+=[^;]+)/g)
    .map((part) => part.trim())
    .filter(Boolean);
}

function parseSetCookie(setCookie: string): { name: string; value: string } | null {
  const [pair] = setCookie.split(';').map((part) => part.trim());
  if (!pair) return null;
  const separator = pair.indexOf('=');
  if (separator <= 0) return null;
  return {
    name: pair.slice(0, separator),
    value: pair.slice(separator + 1),
  };
}

async function proxySsoCallback(
  origin: string,
  body: { provider: 'google'; code: string; state: string; intent: 'login' },
) {
  let callbackRes: Response;
  try {
    callbackRes = await fetch(`${origin}/api/v1/backoffice/auth/sso/callback`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-TV-Client': 'bff-backoffice-session',
      },
      body: JSON.stringify(body),
    });
  } catch (err) {
    return NextResponse.json(
      { errorCode: 'upstream_unreachable', errorMessage: String(err) },
      { status: 502 },
    );
  }

  const data = (await callbackRes.json().catch(() => null)) as Record<string, unknown> | null;
  if (!callbackRes.ok || !data) {
    return NextResponse.json(data ?? { errorCode: 'sso_failed', errorMessage: 'SSO failed' }, {
      status: callbackRes.status,
    });
  }
  const response = NextResponse.json(data, { status: callbackRes.status });
  if ('accessToken' in data && typeof data.sessionId === 'string') {
    applyUpstreamAuthCookies(response, callbackRes);
    applyAdminSidCookie(response, data.sessionId);
  }
  return response;
}
