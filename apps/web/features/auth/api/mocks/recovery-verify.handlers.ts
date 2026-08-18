// MSW handlers — flujo NUEVO de recuperación vía token en la URL (magic-link).
//
// Endpoints:
//   POST /auth/recovery-confirm/verify  → valida el token al cargar la pantalla
//   POST /auth/recovery-confirm   → fija la nueva contraseña con el token
//
// Convención determinista para forzar escenarios (sobre el campo `token`):
//   token empieza por "expired"  → 410 (link caducado)
//   token empieza por "invalid"  → 400 (link inválido)
//   cualquier otro token         → válido, email demo@trainingview.es
//
// El reset siempre devuelve { success: true } salvo token inválido/caducado/vacío.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

const API = getApiBaseUrl();

const DEMO_EMAIL = 'demo@trainingview.es';

type TokenVerdict = 'expired' | 'invalid' | 'valid';

function classifyToken(token: string | undefined): TokenVerdict {
  if (!token) return 'invalid';
  if (token.startsWith('expired')) return 'expired';
  if (token.startsWith('invalid')) return 'invalid';
  return 'valid';
}

export const recoveryVerifyHandlers = [
  // ─── API-POST-auth-recovery-confirm-verify ─────────────────────────────
  http.post(`${API}/auth/recovery-confirm/verify`, async ({ request }) => {
    const body = (await request.json()) as { token?: string };
    const verdict = classifyToken(body?.token);

    if (verdict === 'expired') {
      return HttpResponse.json({ error: 'reset_token_expired' }, { status: 410 });
    }
    if (verdict === 'invalid') {
      return HttpResponse.json({ error: 'reset_token_invalid' }, { status: 400 });
    }
    return HttpResponse.json({ valid: true, email: DEMO_EMAIL });
  }),

  // ─── API-POST-auth-recovery-confirm-token ──────────────────────────────
  http.post(`${API}/auth/recovery-confirm`, async ({ request }) => {
    const body = (await request.json()) as {
      token?: string;
      new_password?: string;
    };
    const verdict = classifyToken(body?.token);

    if (verdict === 'expired') {
      return HttpResponse.json({ error: 'reset_token_expired' }, { status: 410 });
    }
    if (verdict === 'invalid' || !body?.new_password) {
      return HttpResponse.json({ error: 'reset_token_invalid' }, { status: 400 });
    }
    return HttpResponse.json({ success: true });
  }),
];
