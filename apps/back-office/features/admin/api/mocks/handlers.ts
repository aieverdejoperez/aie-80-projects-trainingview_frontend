// MSW handlers · Admin auth (R025) — extraídos de handlers.ts para aislar el surface admin.
// Doctrine: lockout/2FA state vive aquí en Maps en memoria (sustituye Redis backend hasta cableo).

import { MOCK_ADMIN_PASSWORD, findMockAdmin } from '@/lib/admin/mock-fixtures';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { http, HttpResponse } from 'msw';
import {
  MOCK_BREACHES,
  MOCK_DATA_PROCESSING,
  MOCK_DPA,
  MOCK_DSR,
  MOCK_RATE_LIMITS,
  MOCK_RETENTION,
  MOCK_SECURITY_DASHBOARD,
  MOCK_SECURITY_EVENTS,
  filterAuditLog,
} from './audit-security-fixtures';
import { MOCK_BILLING_ADMIN, MOCK_NOTIFICATIONS_ADMIN } from './comm-billing-fixtures';
import { buildDisputeDetail, filterDisputes } from './disputes-fixtures';
import {
  MOCK_EVENTS_ADMIN,
  MOCK_MARKETPLACE_ADMIN,
  MOCK_TOKENS_ADMIN,
} from './events-tokens-fixtures';
import { MOCK_DICTIONARIES, MOCK_FEATURE_FLAGS } from './flags-dicts-fixtures';
import { MOCK_KB_ADMIN, MOCK_TICKETS_ADMIN } from './kb-tickets-fixtures';
import { filterModerationQueue } from './moderation-fixtures';
import { MOCK_I18N, MOCK_SIKU_CONFIG, MOCK_THEMES_ADMIN } from './product-config-fixtures';
import { MOCK_COUPONS, MOCK_KYC_ADMIN } from './promo-kyc-fixtures';
import {
  MOCK_DISCIPLINES,
  MOCK_EXERCISES,
  MOCK_FACTORS,
  MOCK_FACTOR_CATEGORIES,
  MOCK_SPORTS,
  MOCK_SUPPORTED_LOCALES,
} from './sports-catalog-fixtures';
import { MOCK_USERS_DATASET, getMockUserDetail } from './users-fixtures';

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

function attemptKey(_req: Request, email: string): string {
  // Dev: ip no disponible cliente · usar email_lower como key suficiente (unicast).
  return `mock:${email.toLowerCase()}`;
}

function checkLockout(key: string): {
  locked: boolean;
  retryAfterSeconds?: number;
} {
  const rec = attempts.get(key);
  if (!rec) return { locked: false };
  const now = Date.now();
  if (rec.lockedUntil && rec.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSeconds: Math.ceil((rec.lockedUntil - now) / 1000),
    };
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

function checkTfaLockout(key: string): {
  locked: boolean;
  retryAfterSeconds?: number;
} {
  const rec = tfaAttempts.get(key);
  if (!rec) return { locked: false };
  const now = Date.now();
  if (rec.lockedUntil && rec.lockedUntil > now) {
    return {
      locked: true,
      retryAfterSeconds: Math.ceil((rec.lockedUntil - now) / 1000),
    };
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
  http.post(`${API}/backoffice/auth/login`, async ({ request }) => {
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
  http.post(`${API}/backoffice/auth/2fa/verify`, async ({ request }) => {
    const body = (await request.json()) as {
      challenge?: string;
      code?: string;
    };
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
        {
          ok: false,
          code: 'invalid_credentials',
          message: 'Credenciales no válidas.',
        },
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
  http.post(`${API}/backoffice/auth/recovery`, async ({ request }) => {
    const body = (await request.json()) as {
      challenge?: string;
      code?: string;
    };
    if (!body?.challenge || !body?.code || !/^[A-Z0-9]{8}$/.test(body.code)) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'recovery_invalid',
          message: 'Código de recuperación inválido.',
        },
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
        {
          ok: false,
          code: 'recovery_invalid',
          message: 'Código de recuperación inválido.',
        },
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
  http.post(`${API}/backoffice/auth/logout`, () => HttpResponse.json({ ok: true })),

  // ─── API-POST-admin-audit-log ────────────────────────────────────
  // Mock acepta · backend prod persiste en audit_logs Postgres + alerta CRITICAL.
  http.post(`${API}/backoffice/audit-log`, async ({ request }) => {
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
  http.post(`${API}/backoffice/impersonate/start`, async ({ request }) => {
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
    // Mock target lookup: combina MOCK_IMPERSONATE_TARGETS (admins/super_admin) + MOCK_USERS_DATASET (200 users EJ-06).
    const adminTarget = MOCK_IMPERSONATE_TARGETS.find((t) => t.id === body.target_user_id);
    const userTarget = MOCK_USERS_DATASET.find((u) => u.id === body.target_user_id);
    const target = adminTarget
      ? adminTarget
      : userTarget
        ? {
            id: userTarget.id,
            email: userTarget.email,
            name: userTarget.name,
            role: userTarget.roles[0] ?? 'athlete',
          }
        : null;
    if (!target) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'invalid_target',
          message: 'Usuario no encontrado.',
        },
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
  http.post(`${API}/backoffice/impersonate/end`, () => HttpResponse.json({ ok: true })),

  // ─── API-GET-admin-metrics-dashboard (R025.C01 EJ-05) ────────────
  http.get(`${API}/backoffice/metrics/dashboard`, ({ request }) => {
    const url = new URL(request.url);
    const range = (url.searchParams.get('range') ?? '30d') as '7d' | '30d' | '90d' | 'custom';
    return HttpResponse.json(buildDashboardFixture(range));
  }),

  // ─── API-GET-admin-users (R025.C02 EJ-06 · cursor pagination + filtros) ──
  http.get(`${API}/backoffice/users`, ({ request }) => {
    const url = new URL(request.url);
    const cursor = url.searchParams.get('cursor');
    const limit = Math.min(100, Number(url.searchParams.get('limit') ?? 50));
    const q = url.searchParams.get('q')?.toLowerCase() ?? '';
    const role = url.searchParams.get('role');
    const status = url.searchParams.get('status');
    const country = url.searchParams.get('country');
    const kyc = url.searchParams.get('kyc');
    const twoFA = url.searchParams.get('twoFA');
    const sort = url.searchParams.get('sort') ?? 'created_desc';

    const filtered = MOCK_USERS_DATASET.filter((u) => {
      if (
        q &&
        !u.email.toLowerCase().includes(q) &&
        !u.name.toLowerCase().includes(q) &&
        !u.id.includes(q)
      )
        return false;
      if (role && !u.roles.includes(role)) return false;
      if (status === 'active' && !u.isActive) return false;
      if (status === 'suspended' && u.isActive) return false;
      if (country && u.country !== country) return false;
      if (kyc && u.kycStatus !== kyc) return false;
      if (twoFA === 'true' && !u.is2faEnabled) return false;
      if (twoFA === 'false' && u.is2faEnabled) return false;
      return true;
    });

    filtered.sort((a, b) => {
      switch (sort) {
        case 'created_asc':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'last_login_desc':
          return new Date(b.lastLoginAt ?? 0).getTime() - new Date(a.lastLoginAt ?? 0).getTime();
        case 'email_asc':
          return a.email.localeCompare(b.email);
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });

    const startIdx = cursor ? Number.parseInt(cursor, 10) : 0;
    const items = filtered.slice(startIdx, startIdx + limit);
    const nextCursor = startIdx + limit < filtered.length ? String(startIdx + limit) : null;

    return HttpResponse.json({
      items,
      nextCursor,
      totalCount: filtered.length,
    });
  }),

  // ─── API-GET-admin-users-:id (drawer detail) ──────────────────
  http.get(`${API}/backoffice/users/:id`, ({ params }) => {
    const detail = getMockUserDetail(params.id as string);
    if (!detail) {
      return HttpResponse.json({ ok: false, code: 'not_found' }, { status: 404 });
    }
    return HttpResponse.json(detail);
  }),

  // ─── API-POST-admin-users-:id-suspend ─────────────────────────
  http.post(`${API}/backoffice/users/:id/suspend`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      reason?: string;
    } | null;
    if (!body?.reason || body.reason.length < 10) {
      return HttpResponse.json({ ok: false, code: 'reason_too_short' }, { status: 400 });
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── Otras mutations admin users (mocked OK) ──────────────────
  http.post(`${API}/backoffice/users/:id/reactivate`, () => HttpResponse.json({ ok: true })),
  http.post(`${API}/backoffice/users/:id/force-2fa-reset`, () => HttpResponse.json({ ok: true })),
  http.post(`${API}/backoffice/users/:id/force-logout`, () => HttpResponse.json({ ok: true })),
  http.post(`${API}/backoffice/users/:id/export-rgpd`, () =>
    HttpResponse.json({
      ok: true,
      job_id: crypto.randomUUID(),
      estimated_minutes: 15,
    }),
  ),
  http.post(`${API}/backoffice/users/:id/anonymize`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      reason?: string;
    } | null;
    if (!body?.reason || body.reason.length < 10) {
      return HttpResponse.json({ ok: false, code: 'reason_too_short' }, { status: 400 });
    }
    return HttpResponse.json({ ok: true });
  }),
  http.post(`${API}/backoffice/users/bulk`, () => HttpResponse.json({ ok: true })),

  // ─── API-GET-admin-moderation-queue (R025.C03 EJ-07) ──────────
  http.get(`${API}/backoffice/moderation/queue`, ({ request }) => {
    const url = new URL(request.url);
    const items = filterModerationQueue({
      category: url.searchParams.get('category') ?? undefined,
      severity: url.searchParams.get('severity') ?? undefined,
      status: url.searchParams.get('status') ?? undefined,
      slaFilter: (url.searchParams.get('sla') as 'breach' | 'warning' | 'ok' | null) ?? undefined,
    });
    return HttpResponse.json({
      items,
      totalCount: items.length,
    });
  }),

  // ─── API-POST-admin-moderation-decide ─────────────────────────
  // Mock: NO muta el queue array (los tests E2E necesitan estado idéntico
  // por tests). El cliente actualiza la UI optimistically con setItems().
  http.post(`${API}/backoffice/moderation/:id/decide`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      decision?: string;
    } | null;
    if (!body?.decision) {
      return HttpResponse.json({ ok: false, code: 'invalid_decision' }, { status: 400 });
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── API-GET-admin-disputes (R025.C04 EJ-08) ───────────────────
  http.get(`${API}/backoffice/disputes`, ({ request }) => {
    const url = new URL(request.url);
    const items = filterDisputes({
      status: (url.searchParams.get('status') as never) ?? undefined,
      aging: (url.searchParams.get('aging') as never) ?? undefined,
    });
    return HttpResponse.json({ items, totalCount: items.length });
  }),
  http.get(`${API}/backoffice/disputes/:id`, ({ params }) => {
    const detail = buildDisputeDetail(params.id as string);
    if (!detail) return HttpResponse.json({ ok: false }, { status: 404 });
    return HttpResponse.json(detail);
  }),
  http.post(`${API}/backoffice/disputes/:id/resolve`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      compensationPct?: number;
      reason?: string;
    } | null;
    if (!body?.reason || body.reason.length < 20) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'reason_too_short',
          message: 'Motivo debe tener ≥20 chars.',
        },
        { status: 400 },
      );
    }
    // Maker-checker se dispara cuando compensación absoluta >500€.
    // Para simplicidad mock asumimos amountDisputed=1000€ · si compensationPct >50 → >500€.
    const requiresApproval = (body.compensationPct ?? 0) > 50;
    return HttpResponse.json({
      ok: true,
      requiresApproval,
      newStatus: requiresApproval ? 'pending_approval' : 'resolved',
    });
  }),
  http.post(`${API}/backoffice/disputes/:id/approve`, () => HttpResponse.json({ ok: true })),
  http.post(`${API}/backoffice/disputes/:id/escalate`, () => HttpResponse.json({ ok: true })),

  // ─── R025.C05 Audit log query (EJ-09) ─────────────────────────
  http.get(`${API}/backoffice/audit-log/query`, ({ request }) => {
    const url = new URL(request.url);
    const cursor = url.searchParams.get('cursor');
    const limit = Math.min(200, Number(url.searchParams.get('limit') ?? 100));
    const filtered = filterAuditLog({
      actorEmail: url.searchParams.get('actorEmail') ?? undefined,
      action: url.searchParams.get('action') ?? undefined,
      entityType: url.searchParams.get('entityType') ?? undefined,
      severity: (url.searchParams.get('severity') as never) ?? undefined,
      ipAddress: url.searchParams.get('ipAddress') ?? undefined,
      dateFrom: url.searchParams.get('dateFrom') ?? undefined,
      dateTo: url.searchParams.get('dateTo') ?? undefined,
    });
    const startIdx = cursor ? Number.parseInt(cursor, 10) : 0;
    const items = filtered.slice(startIdx, startIdx + limit);
    const nextCursor = startIdx + limit < filtered.length ? String(startIdx + limit) : null;
    return HttpResponse.json({
      items,
      nextCursor,
      totalCount: filtered.length,
    });
  }),

  // ─── R025.C06 Security panel (EJ-09) · 6 sub-resources ────────
  http.get(`${API}/backoffice/security/dashboard`, () =>
    HttpResponse.json(MOCK_SECURITY_DASHBOARD),
  ),
  http.get(`${API}/backoffice/security/breaches`, () => HttpResponse.json(MOCK_BREACHES)),
  http.get(`${API}/backoffice/security/dsr`, () => HttpResponse.json(MOCK_DSR)),
  http.get(`${API}/backoffice/security/retention`, () => HttpResponse.json(MOCK_RETENTION)),
  http.get(`${API}/backoffice/security/rate-limits`, () => HttpResponse.json(MOCK_RATE_LIMITS)),
  http.get(`${API}/backoffice/security/dpa-providers`, () => HttpResponse.json(MOCK_DPA)),
  http.get(`${API}/backoffice/security/data-processing`, () =>
    HttpResponse.json(MOCK_DATA_PROCESSING),
  ),
  http.get(`${API}/backoffice/security/events`, () => HttpResponse.json(MOCK_SECURITY_EVENTS)),
  // Acciones (purga manual, etc.)
  http.post(`${API}/backoffice/security/retention/:category/purge`, () =>
    HttpResponse.json({ ok: true, purgedRecords: 0 }),
  ),

  // ─── R025.C07 Feature flags (EJ-10) ───────────────────────────
  http.get(`${API}/backoffice/feature-flags`, () => HttpResponse.json(MOCK_FEATURE_FLAGS)),
  http.patch(`${API}/backoffice/feature-flags/:id`, async ({ request, params }) => {
    const body = (await request.json().catch(() => null)) as {
      status?: string;
      rolloutPct?: number;
      killSwitch?: boolean;
    } | null;
    if (!body) return HttpResponse.json({ ok: false }, { status: 400 });
    // Mutación in-memory para testing visible (los tests recargan lista tras patch)
    const flag = MOCK_FEATURE_FLAGS.find((f) => f.id === params.id);
    if (flag) {
      if (body.status) flag.status = body.status as never;
      if (typeof body.rolloutPct === 'number') flag.rolloutPct = body.rolloutPct;
      flag.updatedAt = new Date().toISOString();
      flag.history = [
        ...flag.history,
        {
          at: flag.updatedAt,
          actor: 'platform.admin',
          change: body.killSwitch
            ? `Kill switch · status=${body.status ?? flag.status}`
            : `Patch · status=${body.status ?? flag.status} · rollout=${body.rolloutPct ?? flag.rolloutPct}%`,
        },
      ];
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C08 Dictionaries (EJ-10) ────────────────────────────
  http.get(`${API}/backoffice/dictionaries/:type`, ({ params }) => {
    const type = params.type as keyof typeof MOCK_DICTIONARIES;
    return HttpResponse.json(MOCK_DICTIONARIES[type] ?? []);
  }),
  http.patch(`${API}/backoffice/dictionaries/:type/:id`, () => HttpResponse.json({ ok: true })),
  http.post(`${API}/backoffice/dictionaries/user_custom_exercises/:id/approve`, () =>
    HttpResponse.json({ ok: true }),
  ),
  http.post(`${API}/backoffice/dictionaries/user_custom_exercises/:id/reject`, () =>
    HttpResponse.json({ ok: true }),
  ),

  // ─── R025.C09 SIKU config (EJ-11) ──────────────────────────────
  http.get(`${API}/backoffice/siku/config`, () => HttpResponse.json(MOCK_SIKU_CONFIG)),
  http.patch(`${API}/backoffice/siku/config`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      defaultModel?: string;
      killSwitchActive?: boolean;
      globalDailyLimitTokens?: number;
    } | null;
    if (body?.defaultModel) MOCK_SIKU_CONFIG.defaultModel = body.defaultModel as never;
    if (typeof body?.killSwitchActive === 'boolean')
      MOCK_SIKU_CONFIG.killSwitchActive = body.killSwitchActive;
    if (typeof body?.globalDailyLimitTokens === 'number')
      MOCK_SIKU_CONFIG.globalDailyLimitTokens = body.globalDailyLimitTokens;
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C10 Themes admin (EJ-11) ─────────────────────────────
  http.get(`${API}/backoffice/themes`, () => HttpResponse.json(MOCK_THEMES_ADMIN)),
  http.patch(`${API}/backoffice/themes/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      isActive?: boolean;
    } | null;
    const theme = MOCK_THEMES_ADMIN.find((t) => t.id === params.id);
    if (theme && typeof body?.isActive === 'boolean') theme.isActive = body.isActive;
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C11 i18n editor (EJ-11) ──────────────────────────────
  http.get(`${API}/backoffice/i18n/:locale`, () => HttpResponse.json(MOCK_I18N)),
  http.get(`${API}/backoffice/i18n`, () => HttpResponse.json(MOCK_I18N)),
  http.patch(`${API}/backoffice/i18n/:key`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      locale?: string;
      value?: string;
    } | null;
    if (body?.locale && body?.value) {
      const entry = MOCK_I18N.entries.find(
        (e) => e.key === decodeURIComponent(params.key as string),
      );
      if (entry) entry.values[body.locale] = body.value;
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C12 Notifications admin (EJ-12) ──────────────────────
  http.get(`${API}/backoffice/notifications`, () => HttpResponse.json(MOCK_NOTIFICATIONS_ADMIN)),
  http.patch(`${API}/backoffice/notifications/:eventCode/template`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      channel?: string;
      locale?: string;
      subject?: string | null;
      templateBody?: string;
    } | null;
    const event = MOCK_NOTIFICATIONS_ADMIN.eventTypes.find(
      (e) => e.eventCode === decodeURIComponent(params.eventCode as string),
    );
    if (event && body?.channel && body?.locale && typeof body?.templateBody === 'string') {
      const tpl = event.templates.find(
        (t) => t.channel === body.channel && t.locale === body.locale,
      );
      if (tpl) {
        tpl.body = body.templateBody;
        if (typeof body.subject !== 'undefined') tpl.subject = body.subject;
      }
    }
    return HttpResponse.json({ ok: true });
  }),
  http.post(`${API}/backoffice/notifications/broadcast/:id/send`, ({ params }) => {
    const draft = MOCK_NOTIFICATIONS_ADMIN.broadcasts.find((b) => b.id === params.id);
    if (draft) draft.status = 'sent';
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C13 Billing admin (EJ-12) ────────────────────────────
  http.get(`${API}/backoffice/billing`, () => HttpResponse.json(MOCK_BILLING_ADMIN)),
  http.post(`${API}/backoffice/billing/refunds/:id/decide`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      decision?: 'approve' | 'reject';
      reason?: string;
    } | null;
    const refund = MOCK_BILLING_ADMIN.refunds.find((r) => r.id === params.id);
    if (refund && body?.decision) {
      refund.status = body.decision === 'approve' ? 'approved' : 'rejected';
    }
    return HttpResponse.json({ ok: true });
  }),
  http.post(`${API}/backoffice/billing/subscriptions/:id/override`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      newPlan?: string;
      reason?: string;
    } | null;
    const sub = MOCK_BILLING_ADMIN.subscriptions.find((s) => s.id === params.id);
    if (sub && body?.newPlan) {
      sub.plan = body.newPlan as never;
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── Coupons admin (BillingSales · BE-REAL · CouponView shape) ──
  // Path real: /api/v1/backoffice/billing-sales/coupons. Mutan el fixture
  // in-memory para que la lista refleje los cambios con MOCK_API=true.
  // discountType en el View = string ("Percent"|"Amount"); en los Command
  // llega como int (1=Percent, 2=Amount) → se mapea al string al persistir.
  http.get(`${API}/backoffice/billing-sales/coupons`, () => HttpResponse.json(MOCK_COUPONS)),
  http.get(`${API}/backoffice/billing-sales/coupons/:id`, ({ params }) => {
    const coupon = MOCK_COUPONS.find((c) => c.id === params.id);
    if (!coupon) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    return HttpResponse.json(coupon);
  }),
  http.post(`${API}/backoffice/billing-sales/coupons`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      code?: string;
      discountType?: number;
      discountValue?: number;
      startsOn?: string | null;
      expiresOn?: string | null;
      maxRedemptions?: number | null;
      isActive?: boolean;
    } | null;
    if (!body?.code?.trim() || (body.discountType !== 1 && body.discountType !== 2)) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const created = {
      id: nextCatalogId(),
      code: body.code.trim().toUpperCase(),
      discountType: body.discountType === 1 ? ('Percent' as const) : ('Amount' as const),
      discountValue: body.discountValue ?? 0,
      startsOn: body.startsOn ?? null,
      expiresOn: body.expiresOn ?? null,
      maxRedemptions: body.maxRedemptions ?? null,
      redemptionCount: 0,
      isActive: body.isActive ?? true,
    };
    MOCK_COUPONS.push(created);
    return HttpResponse.json(created, { status: 201 });
  }),
  http.put(`${API}/backoffice/billing-sales/coupons/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      code?: string;
      discountType?: number;
      discountValue?: number;
      startsOn?: string | null;
      expiresOn?: string | null;
      maxRedemptions?: number | null;
      isActive?: boolean;
    } | null;
    const idx = MOCK_COUPONS.findIndex((c) => c.id === params.id);
    const current = MOCK_COUPONS[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    const updated = {
      ...current,
      ...(body?.code !== undefined ? { code: body.code.trim().toUpperCase() } : {}),
      ...(body?.discountType !== undefined
        ? { discountType: body.discountType === 1 ? ('Percent' as const) : ('Amount' as const) }
        : {}),
      ...(body?.discountValue !== undefined ? { discountValue: body.discountValue } : {}),
      ...(body?.startsOn !== undefined ? { startsOn: body.startsOn } : {}),
      ...(body?.expiresOn !== undefined ? { expiresOn: body.expiresOn } : {}),
      ...(body?.maxRedemptions !== undefined ? { maxRedemptions: body.maxRedemptions } : {}),
      ...(body?.isActive !== undefined ? { isActive: body.isActive } : {}),
    };
    MOCK_COUPONS[idx] = updated;
    return HttpResponse.json(updated);
  }),

  // ─── R025.C15 KYC / KYB admin (EJ-13) ──────────────────────────
  http.get(`${API}/backoffice/kyc`, () => HttpResponse.json(MOCK_KYC_ADMIN)),
  http.post(`${API}/backoffice/kyc/:id/decide`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      decision?: 'approve' | 'reject' | 'request_info';
      reason?: string;
    } | null;
    const kyc = MOCK_KYC_ADMIN.cases.find((c) => c.id === params.id);
    if (kyc && body?.decision) {
      kyc.status =
        body.decision === 'approve'
          ? 'approved'
          : body.decision === 'reject'
            ? 'rejected'
            : 'info_requested';
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C16 KB admin (EJ-14) ─────────────────────────────────
  http.get(`${API}/backoffice/kb`, () => HttpResponse.json(MOCK_KB_ADMIN)),
  http.patch(`${API}/backoffice/kb/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      title?: string;
      body?: string;
      metaDescription?: string;
      status?: 'draft' | 'published' | 'archived';
    } | null;
    const article = MOCK_KB_ADMIN.articles.find((a) => a.id === params.id);
    if (article && body) {
      if (typeof body.title === 'string') article.title = body.title;
      if (typeof body.body === 'string') article.body = body.body;
      if (typeof body.metaDescription === 'string') article.metaDescription = body.metaDescription;
      if (body.status) article.status = body.status;
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C17 Tickets admin (EJ-14) ────────────────────────────
  http.get(`${API}/backoffice/tickets`, () => HttpResponse.json(MOCK_TICKETS_ADMIN)),
  http.post(`${API}/backoffice/tickets/:id/reply`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      body?: string;
      templateId?: string | null;
    } | null;
    const ticket = MOCK_TICKETS_ADMIN.tickets.find((t) => t.id === params.id);
    if (ticket && body?.body) {
      ticket.messages.push({
        id: `msg-${Date.now()}`,
        authorType: 'admin',
        authorEmail: 'platform.admin@trainingview.test',
        body: body.body,
        createdAt: new Date().toISOString(),
      });
      ticket.updatedAt = new Date().toISOString();
      if (ticket.status === 'new') ticket.status = 'open';
    }
    return HttpResponse.json({ ok: true });
  }),
  http.patch(`${API}/backoffice/tickets/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      status?: string;
      assignedTo?: string | null;
    } | null;
    const ticket = MOCK_TICKETS_ADMIN.tickets.find((t) => t.id === params.id);
    if (ticket && body) {
      if (body.status) ticket.status = body.status as never;
      if (body.assignedTo !== undefined) ticket.assignedTo = body.assignedTo;
      ticket.updatedAt = new Date().toISOString();
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C18 Events admin (EJ-15) ─────────────────────────────
  http.get(`${API}/backoffice/events`, () => HttpResponse.json(MOCK_EVENTS_ADMIN)),
  http.post(`${API}/backoffice/events/:id/decide`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      decision?: 'approve' | 'reject';
      reason?: string;
    } | null;
    const evt = MOCK_EVENTS_ADMIN.events.find((e) => e.id === params.id);
    if (evt && body?.decision) {
      evt.status = body.decision === 'approve' ? 'approved' : 'rejected';
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C19 Tokens admin (EJ-15) ─────────────────────────────
  http.get(`${API}/backoffice/tokens`, () => HttpResponse.json(MOCK_TOKENS_ADMIN)),
  http.post(`${API}/backoffice/tokens/mint/:id/approve`, ({ params }) => {
    const req = MOCK_TOKENS_ADMIN.pendingMintRequests.find((m) => m.id === params.id);
    if (req && !req.approvals.includes('super.admin@trainingview.test')) {
      req.approvals.push('super.admin@trainingview.test');
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── R025.C19 Marketplace admin (EJ-15) ────────────────────────
  http.get(`${API}/backoffice/marketplace`, () => HttpResponse.json(MOCK_MARKETPLACE_ADMIN)),
  http.post(`${API}/backoffice/marketplace/products/:id/decide`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      decision?: 'approve' | 'reject';
      reason?: string;
    } | null;
    const product = MOCK_MARKETPLACE_ADMIN.pendingProducts.find((p) => p.id === params.id);
    if (product && body?.decision) {
      product.status = body.decision === 'approve' ? 'approved' : 'rejected';
    }
    return HttpResponse.json({ ok: true });
  }),

  // ─── Sports Catalog (Catálogo de deportes · BE-REAL) ───────────
  // Mapean al módulo real BackofficeApi SportsCatalog. GET lista read-only.
  http.get(`${API}/backoffice/sports-catalog/sports`, () => HttpResponse.json(MOCK_SPORTS)),
  http.get(`${API}/backoffice/sports-catalog/disciplines`, () =>
    HttpResponse.json(MOCK_DISCIPLINES),
  ),
  http.get(`${API}/backoffice/sports-catalog/exercises`, () => HttpResponse.json(MOCK_EXERCISES)),
  http.get(`${API}/backoffice/sports-catalog/factors`, () => HttpResponse.json(MOCK_FACTORS)),
  http.get(`${API}/backoffice/sports-catalog/training-factor-categories`, () =>
    HttpResponse.json(MOCK_FACTOR_CATEGORIES),
  ),
  http.get(`${API}/backoffice/sports-catalog/locales`, () =>
    HttpResponse.json({ items: MOCK_SUPPORTED_LOCALES }),
  ),

  // ─── Sports Catalog · CRUD (POST/PUT · BE-REAL) ───────────────
  // Mutan los fixtures in-memory para que la lista refleje el cambio con
  // MOCK_API=true. IDs deterministas (contador incremental, sin crypto) para
  // evitar mismatch SSR/hidratación. Devuelven la entidad creada/actualizada.
  http.post(`${API}/backoffice/sports-catalog/sports`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as { name?: string } | null;
    if (!body?.name?.trim()) {
      return HttpResponse.json({ error: 'name_required' }, { status: 400 });
    }
    const sport = { id: nextCatalogId(), name: body.name.trim() };
    MOCK_SPORTS.push(sport);
    return HttpResponse.json(sport, { status: 201 });
  }),
  http.put(`${API}/backoffice/sports-catalog/sports/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as { name?: string } | null;
    const idx = MOCK_SPORTS.findIndex((s) => s.id === params.id);
    const current = MOCK_SPORTS[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (!body?.name?.trim()) {
      return HttpResponse.json({ error: 'name_required' }, { status: 400 });
    }
    const updated = { ...current, name: body.name.trim() };
    MOCK_SPORTS[idx] = updated;
    return HttpResponse.json(updated);
  }),

  http.post(`${API}/backoffice/sports-catalog/disciplines`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      sportId?: string;
      name?: string;
      exerciseIds?: string[];
    } | null;
    if (!body?.sportId || !body?.name?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const discipline = {
      id: nextCatalogId(),
      sportId: body.sportId,
      name: body.name.trim(),
      exerciseIds: body.exerciseIds ?? [],
    };
    MOCK_DISCIPLINES.push(discipline);
    return HttpResponse.json(discipline, { status: 201 });
  }),
  http.put(`${API}/backoffice/sports-catalog/disciplines/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      sportId?: string;
      name?: string;
      exerciseIds?: string[];
    } | null;
    const idx = MOCK_DISCIPLINES.findIndex((d) => d.id === params.id);
    const current = MOCK_DISCIPLINES[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (!body?.sportId || !body?.name?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const updated = {
      ...current,
      sportId: body.sportId,
      name: body.name.trim(),
      exerciseIds: body.exerciseIds ?? current.exerciseIds,
    };
    MOCK_DISCIPLINES[idx] = updated;
    return HttpResponse.json(updated);
  }),

  http.post(`${API}/backoffice/sports-catalog/exercises`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      sportId?: string;
      name?: string;
      requiredFactorIds?: string[];
    } | null;
    if (!body?.sportId || !body?.name?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const exercise = {
      id: nextCatalogId(),
      sportId: body.sportId,
      name: body.name.trim(),
      requiredFactorIds: body.requiredFactorIds ?? [],
    };
    MOCK_EXERCISES.push(exercise);
    return HttpResponse.json(exercise, { status: 201 });
  }),
  http.put(`${API}/backoffice/sports-catalog/exercises/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      sportId?: string;
      name?: string;
      requiredFactorIds?: string[];
    } | null;
    const idx = MOCK_EXERCISES.findIndex((e) => e.id === params.id);
    const current = MOCK_EXERCISES[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (!body?.sportId || !body?.name?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const updated = {
      ...current,
      sportId: body.sportId,
      name: body.name.trim(),
      requiredFactorIds: body.requiredFactorIds ?? current.requiredFactorIds,
    };
    MOCK_EXERCISES[idx] = updated;
    return HttpResponse.json(updated);
  }),

  http.post(`${API}/backoffice/sports-catalog/factors`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      categoryId?: string;
      name?: string;
      applicableSportIds?: string[];
    } | null;
    if (!body?.categoryId || !body?.name?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const applicableSportIds = body.applicableSportIds ?? [];
    const factor = {
      id: nextCatalogId(),
      categoryId: body.categoryId,
      name: body.name.trim(),
      applicableSportIds,
      // Derivado en backend: lista vacía → aplica a todos los deportes.
      appliesToAllSports: applicableSportIds.length === 0,
    };
    MOCK_FACTORS.push(factor);
    return HttpResponse.json(factor, { status: 201 });
  }),
  http.put(`${API}/backoffice/sports-catalog/factors/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      categoryId?: string;
      name?: string;
      applicableSportIds?: string[];
    } | null;
    const idx = MOCK_FACTORS.findIndex((f) => f.id === params.id);
    const current = MOCK_FACTORS[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (!body?.categoryId || !body?.name?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const applicableSportIds = body.applicableSportIds ?? current.applicableSportIds;
    const updated = {
      ...current,
      categoryId: body.categoryId,
      name: body.name.trim(),
      applicableSportIds,
      appliesToAllSports: applicableSportIds.length === 0,
    };
    MOCK_FACTORS[idx] = updated;
    return HttpResponse.json(updated);
  }),
];

// ─── ID generator catálogo · contador incremental determinista (no crypto) ──
// GUID v4-shaped con sufijo correlativo para no romper validación uuid Zod.
let catalogIdSeq = 900;
function nextCatalogId(): string {
  catalogIdSeq += 1;
  const tail = String(catalogIdSeq).padStart(12, '0');
  return `99999999-9999-4999-8999-${tail}`;
}

// ─── Dashboard fixture builder (mock realista · 30 puntos sparkline) ───
function buildDashboardFixture(range: '7d' | '30d' | '90d' | 'custom') {
  const now = Date.now();
  const fromMs =
    range === '7d'
      ? now - 7 * 24 * 60 * 60 * 1000
      : range === '90d'
        ? now - 90 * 24 * 60 * 60 * 1000
        : now - 30 * 24 * 60 * 60 * 1000;

  const sparkline = (base: number, variance: number, trend = 0) =>
    Array.from({ length: 30 }, (_, i) => {
      const t = i / 29;
      const noise = (Math.sin(i * 1.7) + Math.cos(i * 2.3)) * variance * 0.3;
      return Math.max(0, base + trend * t + noise);
    });

  return {
    range: {
      from: new Date(fromMs).toISOString(),
      to: new Date(now).toISOString(),
    },
    kpis: {
      mau: {
        value: 48230,
        deltaPct: 8.4,
        sparkline: sparkline(45000, 2500, 4000),
      },
      dau: {
        value: 12480,
        deltaPct: 3.1,
        sparkline: sparkline(12000, 800, 600),
      },
      mrr: {
        value: 184500, // EUR
        deltaPct: 12.7,
        sparkline: sparkline(165000, 8000, 22000),
      },
      churnMonthly: {
        value: 2.4, // %
        deltaPct: -0.6,
        sparkline: sparkline(3.0, 0.4, -0.7),
      },
      fillRate: {
        value: 87.2, // %
        deltaPct: 2.1,
        sparkline: sparkline(85, 3, 3),
      },
      reviewBacklog: {
        value: 23, // creatividades pending
        deltaPct: -18.5,
        sparkline: sparkline(35, 8, -15),
      },
      timeToApproveMinutes: {
        value: 47, // median
        deltaPct: -12.3,
        sparkline: sparkline(60, 10, -15),
      },
      fraudRate: {
        value: 0.34, // %
        deltaPct: 5.0,
        sparkline: sparkline(0.32, 0.06, 0.04),
      },
    },
    alerts: [
      {
        id: 'alert-001',
        severity: 'CRITICAL' as const,
        title: 'Brecha de seguridad abierta · Bloque 18.6',
        countdownSeconds: 64 * 3600, // 64h restantes de plazo 72h AEPD
        href: `${ADMIN_ROUTES.security()}/breaches`,
      },
      {
        id: 'alert-002',
        severity: 'HIGH' as const,
        title: '3 DSR (Art.15) próximos a vencer SLA 30d',
        countdownSeconds: 48 * 3600,
        href: `${ADMIN_ROUTES.security()}/dsr`,
      },
      {
        id: 'alert-003',
        severity: 'HIGH' as const,
        title: 'Payouts >30d pendientes liquidación',
        countdownSeconds: null,
        href: ADMIN_ROUTES.billing(),
      },
      {
        id: 'alert-004',
        severity: 'MEDIUM' as const,
        title: 'KYC backlog: 12 profesionales >72h',
        countdownSeconds: null,
        href: ADMIN_ROUTES.kyc(),
      },
      {
        id: 'alert-005',
        severity: 'MEDIUM' as const,
        title: 'DPAs próximos a vencer (<60d): Veriff, Stripe',
        countdownSeconds: null,
        href: `${ADMIN_ROUTES.security()}/dpa-providers`,
      },
    ],
    topAdvertisers: [
      { id: 'adv-001', name: 'TrailRunners Co', revenue30d: 24500 },
      { id: 'adv-002', name: 'Garmin España', revenue30d: 18200 },
      { id: 'adv-003', name: 'Polar Iberia', revenue30d: 14800 },
      { id: 'adv-004', name: 'Maurten Nutrition', revenue30d: 11200 },
      { id: 'adv-005', name: 'Salomon Sports', revenue30d: 9800 },
      { id: 'adv-006', name: 'Asics Running', revenue30d: 8400 },
      { id: 'adv-007', name: 'Suunto Watches', revenue30d: 7100 },
      { id: 'adv-008', name: 'Wahoo Fitness', revenue30d: 6300 },
      { id: 'adv-009', name: 'NamedSport', revenue30d: 5400 },
      { id: 'adv-010', name: 'Compressport', revenue30d: 4800 },
    ],
    partnerPipeline: [
      { stage: 'Lead', count: 84 },
      { stage: 'Qualified', count: 47 },
      { stage: 'KYC pending', count: 23 },
      { stage: 'KYC approved', count: 18 },
      { stage: 'Active', count: 142 },
      { stage: 'Churned', count: 9 },
    ],
    payoutAging: [
      { bucket: '<30d' as const, amountEur: 28400 },
      { bucket: '30-60d' as const, amountEur: 4800 },
      { bucket: '60-90d' as const, amountEur: 1200 },
      { bucket: '>90d' as const, amountEur: 600 },
    ],
    systemHealth: {
      uptimePct: 99.94,
      error5xxRate: 0.0008,
      latencyP95Ms: 184,
    },
  };
}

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
