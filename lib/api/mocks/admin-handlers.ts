// MSW handlers · Admin auth (R025) — extraídos de handlers.ts para aislar el surface admin.
// Doctrine: lockout/2FA state vive aquí en Maps en memoria (sustituye Redis backend hasta cableo).

import { http, HttpResponse } from 'msw';
import { findMockAdmin, MOCK_ADMIN_PASSWORD } from '@/lib/admin/mock-fixtures';

const API = process.env.NEXT_PUBLIC_API_BASE_URL ?? '/api';

// ─── Lockout state (Map en memoria · clave: ip:email_lower) ──────────
// Reset al recargar (HMR) — coherente con backend Redis TTL real.
const LOCKOUT_MAX_ATTEMPTS = 5;
const LOCKOUT_WINDOW_MS = 15 * 60 * 1000; // 15min sliding
const LOCKOUT_RETRY_AFTER_MS = 15 * 60 * 1000;

interface AttemptRecord {
  count: number;
  windowStart: number;
  lockedUntil: number | null;
}

const attempts = new Map<string, AttemptRecord>();

function attemptKey(req: Request, email: string): string {
  // Dev: ip no disponible cliente · usar email_lower como key suficiente (unicast).
  return `mock:${email.toLowerCase()}`;
}

function checkLockout(key: string): { locked: boolean; retryAfterSeconds?: number } {
  const rec = attempts.get(key);
  if (!rec) return { locked: false };
  const now = Date.now();
  if (rec.lockedUntil && rec.lockedUntil > now) {
    return { locked: true, retryAfterSeconds: Math.ceil((rec.lockedUntil - now) / 1000) };
  }
  // Expired window → cleanup
  if (now - rec.windowStart > LOCKOUT_WINDOW_MS) {
    attempts.delete(key);
  }
  return { locked: false };
}

function registerFailure(key: string): void {
  const now = Date.now();
  const rec = attempts.get(key);
  if (!rec || now - rec.windowStart > LOCKOUT_WINDOW_MS) {
    attempts.set(key, { count: 1, windowStart: now, lockedUntil: null });
    return;
  }
  rec.count += 1;
  if (rec.count >= LOCKOUT_MAX_ATTEMPTS) {
    rec.lockedUntil = now + LOCKOUT_RETRY_AFTER_MS;
  }
}

function clearAttempts(key: string): void {
  attempts.delete(key);
}

// ─── Challenges 2FA · Map clave→email (efímero hasta /verify) ────────
const challenges = new Map<string, { email: string; createdAt: number }>();
const CHALLENGE_TTL_MS = 5 * 60 * 1000;

function issueChallenge(email: string): string {
  const id = `mock-challenge-${crypto.randomUUID()}`;
  challenges.set(id, { email, createdAt: Date.now() });
  return id;
}

function consumeChallenge(challengeId: string): { email: string } | null {
  const rec = challenges.get(challengeId);
  if (!rec) return null;
  if (Date.now() - rec.createdAt > CHALLENGE_TTL_MS) {
    challenges.delete(challengeId);
    return null;
  }
  return { email: rec.email };
}

// ─── 2FA lockout · 5 fallos código → 24h locked (clave: email_lower) ──
const TFA_MAX_ATTEMPTS = 5;
const TFA_LOCKOUT_MS = 24 * 60 * 60 * 1000; // 24h

interface TfaAttemptRecord {
  count: number;
  lockedUntil: number | null;
}

const tfaAttempts = new Map<string, TfaAttemptRecord>();

function tfaAttemptKey(email: string): string {
  return `tfa:${email.toLowerCase()}`;
}

function checkTfaLockout(key: string): { locked: boolean; retryAfterSeconds?: number } {
  const rec = tfaAttempts.get(key);
  if (!rec) return { locked: false };
  const now = Date.now();
  if (rec.lockedUntil && rec.lockedUntil > now) {
    return { locked: true, retryAfterSeconds: Math.ceil((rec.lockedUntil - now) / 1000) };
  }
  return { locked: false };
}

function registerTfaFailure(key: string): TfaAttemptRecord {
  const rec = tfaAttempts.get(key) ?? { count: 0, lockedUntil: null };
  rec.count += 1;
  if (rec.count >= TFA_MAX_ATTEMPTS) {
    rec.lockedUntil = Date.now() + TFA_LOCKOUT_MS;
  }
  tfaAttempts.set(key, rec);
  return rec;
}

function clearTfaAttempts(key: string): void {
  tfaAttempts.delete(key);
}

// ─── Recovery codes · contador por email (10 inicial · decrementa al usar) ──
const recoveryRemaining = new Map<string, number>();
const RECOVERY_INITIAL = 10;

function getRecoveryRemaining(email: string): number {
  const key = email.toLowerCase();
  if (!recoveryRemaining.has(key)) {
    recoveryRemaining.set(key, RECOVERY_INITIAL);
  }
  return recoveryRemaining.get(key) ?? 0;
}

function consumeRecoveryCode(email: string): number {
  const key = email.toLowerCase();
  const current = getRecoveryRemaining(email);
  if (current <= 0) return 0;
  const next = current - 1;
  recoveryRemaining.set(key, next);
  return next;
}

// ─── HANDLERS ───────────────────────────────────────────────────────

export const adminAuthHandlers = [
  // ─── API-POST-auth-admin-login ───────────────────────────────────
  http.post(`${API}/auth/admin/login`, async ({ request }) => {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      remember_device?: boolean;
    };

    // Valida shape mínimo (Zod cliente ya validó pero defensa server)
    if (!body?.email || !body?.password) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'invalid_credentials',
          message: 'Credenciales no válidas.',
        },
        { status: 401 },
      );
    }

    const key = attemptKey(request, body.email);

    // Lockout check
    const lockout = checkLockout(key);
    if (lockout.locked) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'account_locked',
          message: 'Cuenta bloqueada temporalmente.',
          retry_after_seconds: lockout.retryAfterSeconds,
        },
        { status: 401 },
      );
    }

    // Anti-enum: misma respuesta genérica para email-no-existe / password-mal / rol-no-admin.
    const user = findMockAdmin(body.email);
    if (!user || body.password !== MOCK_ADMIN_PASSWORD) {
      registerFailure(key);
      const after = checkLockout(key);
      if (after.locked) {
        return HttpResponse.json(
          {
            ok: false,
            code: 'account_locked',
            message: 'Cuenta bloqueada temporalmente.',
            retry_after_seconds: after.retryAfterSeconds,
          },
          { status: 401 },
        );
      }
      return HttpResponse.json(
        {
          ok: false,
          code: 'invalid_credentials',
          message: 'Credenciales no válidas.',
        },
        { status: 401 },
      );
    }

    // Éxito → emitir challenge 2FA · clear attempts
    clearAttempts(key);
    const challenge = issueChallenge(user.email);

    return HttpResponse.json({
      ok: true,
      requires_2fa: true,
      challenge,
      email_canonical: user.email.toLowerCase(),
    });
  }),

  // ─── API-POST-auth-admin-2fa-verify (EJ-03 · lockout 5 fallos → 24h) ──
  // Mock: code === '123456' acepta. Tras 5 fallos → two_factor_locked 24h.
  http.post(`${API}/auth/admin/2fa/verify`, async ({ request }) => {
    const body = (await request.json()) as { challenge?: string; code?: string };
    if (!body?.challenge || !body?.code) {
      return HttpResponse.json(
        { ok: false, code: 'two_factor_invalid', message: 'Código no válido.' },
        { status: 401 },
      );
    }
    const ch = consumeChallenge(body.challenge);
    if (!ch) {
      return HttpResponse.json(
        { ok: false, code: 'session_expired', message: 'Sesión 2FA caducada.' },
        { status: 401 },
      );
    }
    const tfaKey = tfaAttemptKey(ch.email);
    // Pre-check lockout
    const lockout = checkTfaLockout(tfaKey);
    if (lockout.locked) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'two_factor_locked',
          message: 'Verificación 2FA bloqueada por demasiados intentos.',
          retry_after_seconds: lockout.retryAfterSeconds,
        },
        { status: 401 },
      );
    }
    if (body.code !== '123456') {
      const after = registerTfaFailure(tfaKey);
      if (after.lockedUntil) {
        return HttpResponse.json(
          {
            ok: false,
            code: 'two_factor_locked',
            message: 'Verificación 2FA bloqueada por demasiados intentos.',
            retry_after_seconds: Math.ceil((after.lockedUntil - Date.now()) / 1000),
          },
          { status: 401 },
        );
      }
      return HttpResponse.json(
        { ok: false, code: 'two_factor_invalid', message: 'Código no válido.' },
        { status: 401 },
      );
    }
    const user = findMockAdmin(ch.email);
    if (!user) {
      return HttpResponse.json(
        { ok: false, code: 'invalid_credentials', message: 'Credenciales no válidas.' },
        { status: 401 },
      );
    }
    clearTfaAttempts(tfaKey);
    return HttpResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  }),

  // ─── API-POST-auth-admin-recovery (EJ-03 · contador codes restantes) ──
  http.post(`${API}/auth/admin/recovery`, async ({ request }) => {
    const body = (await request.json()) as { challenge?: string; code?: string };
    if (!body?.challenge || !body?.code || !/^[A-Z0-9]{8}$/.test(body.code)) {
      return HttpResponse.json(
        { ok: false, code: 'recovery_invalid', message: 'Código de recuperación inválido.' },
        { status: 401 },
      );
    }
    const ch = consumeChallenge(body.challenge);
    if (!ch) {
      return HttpResponse.json(
        { ok: false, code: 'session_expired', message: 'Sesión caducada.' },
        { status: 401 },
      );
    }
    const remaining = getRecoveryRemaining(ch.email);
    if (remaining <= 0) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'recovery_exhausted',
          message: 'No quedan códigos de recuperación disponibles.',
        },
        { status: 401 },
      );
    }
    const user = findMockAdmin(ch.email);
    if (!user) {
      return HttpResponse.json(
        { ok: false, code: 'recovery_invalid', message: 'Código de recuperación inválido.' },
        { status: 401 },
      );
    }
    // Mock: cualquier código 8-chars uppercase es válido. Decrementa contador.
    const left = consumeRecoveryCode(ch.email);
    // Si fue el último código, también limpia 2FA lockout (admin re-genera codes después).
    if (left === 0) clearTfaAttempts(tfaAttemptKey(ch.email));
    return HttpResponse.json({
      ok: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      remaining_codes: left,
    });
  }),

  // ─── API-POST-auth-admin-logout ──────────────────────────────────
  http.post(`${API}/auth/admin/logout`, () => HttpResponse.json({ ok: true })),

  // ─── API-POST-admin-audit-log ────────────────────────────────────
  // Mock acepta · backend prod persiste en audit_logs Postgres + alerta CRITICAL.
  http.post(`${API}/admin/audit-log`, async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;
    if (!body || typeof body !== 'object' || !('action' in body)) {
      return HttpResponse.json({ ok: false, error: 'invalid_body' }, { status: 400 });
    }
    return HttpResponse.json({
      ok: true,
      audit_id: crypto.randomUUID(),
      recorded_at: new Date().toISOString(),
    });
  }),

  // ─── API-POST-admin-impersonate-start (ADR admin-003) ────────────
  // Validaciones: target existe · NO super_admin · motivo >=20 chars.
  // Sub-roles aún sin scoping fino en mock (EJ-06 lo añadirá con context users real).
  http.post(`${API}/admin/impersonate/start`, async ({ request }) => {
    const body = (await request.json()) as {
      target_user_id?: string;
      reason?: string;
    };
    if (!body?.target_user_id || !body?.reason) {
      return HttpResponse.json(
        { ok: false, code: 'invalid_target', message: 'Datos incompletos.' },
        { status: 400 },
      );
    }
    if (body.reason.length < 20) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'reason_too_short',
          message: 'El motivo debe tener al menos 20 caracteres.',
        },
        { status: 400 },
      );
    }
    // Mock: target lookup. Si target_user_id matchea un mock admin con role super_admin → forbidden.
    const targets = MOCK_IMPERSONATE_TARGETS;
    const target = targets.find((t) => t.id === body.target_user_id);
    if (!target) {
      return HttpResponse.json(
        { ok: false, code: 'invalid_target', message: 'Usuario no encontrado.' },
        { status: 404 },
      );
    }
    if (target.role === 'super_admin') {
      return HttpResponse.json(
        {
          ok: false,
          code: 'forbidden_super_admin',
          message: 'No puedes impersonar a un super_admin.',
        },
        { status: 403 },
      );
    }
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();
    return HttpResponse.json({
      ok: true,
      scoped_token: `mock-impersonate-${crypto.randomUUID()}`,
      expires_at: expiresAt,
      target,
    });
  }),

  // ─── API-POST-admin-impersonate-end ──────────────────────────────
  http.post(`${API}/admin/impersonate/end`, () => HttpResponse.json({ ok: true })),
];

// ─── Mock targets impersonate (provisional EJ-04 · sustituye lookup users tabla EJ-06) ─
const MOCK_IMPERSONATE_TARGETS = [
  {
    id: '00000002-0000-4000-8000-000000000001',
    email: 'athlete.demo@trainingview.test',
    name: 'Atleta Demo',
    role: 'athlete',
  },
  {
    id: '00000002-0000-4000-8000-000000000002',
    email: 'coach.demo@trainingview.test',
    name: 'Coach Demo',
    role: 'coach',
  },
  {
    id: '00000002-0000-4000-8000-000000000003',
    email: 'org.demo@trainingview.test',
    name: 'Org Demo',
    role: 'org_admin',
  },
  {
    id: '00000001-0000-4000-8000-000000000001', // super_admin (debe rechazarse)
    email: 'super.admin@trainingview.test',
    name: 'Super Admin',
    role: 'super_admin',
  },
];

/** Export para usarse desde test fixtures + futura integración EJ-06 users page. */
export { MOCK_IMPERSONATE_TARGETS };
