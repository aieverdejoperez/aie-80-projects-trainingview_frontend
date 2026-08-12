// MSW handler — callback del magic-link de LOGIN (TV-131/TV-512).
//
// Endpoint:
//   POST /auth/magic-verify  → canjea el token del email por una sesión
//
// Convención determinista para forzar escenarios (sobre el campo `token`):
//   token empieza por "expired"  → 410 (link caducado)
//   token empieza por "invalid"  → 400 (link inválido)
//   token empieza por "2fa"      → 200 con reto 2FA (login-requires-2fa)
//   cualquier otro token         → 200 con la MISMA sesión que login (login-success)
//
// La sesión devuelta reutiliza la fixture de login (login-success.json) para que
// el payload sea coherente con el flujo de login real. El backend setea las
// cookies httpOnly de sesión; el body trae el AuthSessionResponse (5 campos).

import { http, HttpResponse } from 'msw';

import { getApiBaseUrl } from '@/lib/api/base-url';
import loginRequires2fa from './fixtures/login-requires-2fa.json';
import loginSuccess from './fixtures/login-success.json';

const API = getApiBaseUrl();

type TokenVerdict = 'expired' | 'invalid' | 'requires_2fa' | 'valid';

function classifyToken(token: string | undefined): TokenVerdict {
  if (!token) return 'invalid';
  if (token.startsWith('expired')) return 'expired';
  if (token.startsWith('invalid')) return 'invalid';
  if (token.startsWith('2fa')) return 'requires_2fa';
  return 'valid';
}

export const magicVerifyHandlers = [
  // ─── API-POST-auth-magic-verify ──────────────────────────────────────────
  http.post(`${API}/auth/magic-verify`, async ({ request }) => {
    const body = (await request.json()) as { token?: string };
    const verdict = classifyToken(body?.token);

    if (verdict === 'expired') {
      return HttpResponse.json({ error: 'token_expired' }, { status: 410 });
    }
    if (verdict === 'invalid') {
      return HttpResponse.json({ error: 'invalid_token' }, { status: 400 });
    }
    if (verdict === 'requires_2fa') {
      return HttpResponse.json(loginRequires2fa);
    }
    // Sesión válida: mismo payload que login. El backend real setea las cookies
    // httpOnly de sesión en esta respuesta.
    return HttpResponse.json(loginSuccess);
  }),
];
