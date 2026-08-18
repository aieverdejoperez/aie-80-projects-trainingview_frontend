// MSW handlers · Admin auth (R025) — extraídos de handlers.ts para aislar el surface admin.
// Doctrine: lockout/2FA state vive aquí en Maps en memoria (sustituye Redis backend hasta cableo).

import {
  MOCK_ADMIN_PASSWORD,
  canRequestBackofficeMagicLink,
  findMockAdmin,
} from '@/lib/admin/mock-fixtures';
import { useAdminPermissionStore } from '@/lib/admin/permission-store';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';
import type { BillingPlan, SubscriptionPlanCatalogItem } from '../contracts/comm-billing.contract';
import {
  MOCK_AUDIT_LOG,
  MOCK_BREACHES,
  MOCK_DATA_PROCESSING,
  MOCK_DPA,
  MOCK_DSR,
  MOCK_RATE_LIMITS,
  MOCK_RETENTION,
  MOCK_SECURITY_DASHBOARD,
  MOCK_SECURITY_EVENTS,
} from './audit-security-fixtures';
import {
  MOCK_BILLING_ADMIN,
  MOCK_NOTIFICATIONS_ADMIN,
  MOCK_NOTIFICATION_TEMPLATE_TYPES,
  MOCK_SUBSCRIPTION_PLANS,
} from './comm-billing-fixtures';
import { buildDisputeDetail, filterDisputes } from './disputes-fixtures';
import {
  MOCK_EVENTS_ADMIN,
  MOCK_MARKETPLACE_ADMIN,
  MOCK_TOKENS_ADMIN,
} from './events-tokens-fixtures';
import { MOCK_DICTIONARIES, MOCK_FEATURE_FLAGS } from './flags-dicts-fixtures';
import {
  assignRolePermissionsFixture,
  getCatalogSyncStatusFixture,
  getPermissionCatalogFixtures,
  getRoleCatalogFixtures,
  getRolePermissionAssignmentsFixture,
  revokeRolePermissionFixture,
  syncCatalogFixtures,
  updatePermissionDescriptionFixture,
  updateRoleDescriptionFixture,
  upsertPermissionTranslationFixture,
  upsertRoleTranslationFixture,
} from './identity-access-fixtures';
import { MOCK_KB_ADMIN, MOCK_TICKETS_ADMIN } from './kb-tickets-fixtures';
import { filterModerationQueue } from './moderation-fixtures';
import { MOCK_I18N, MOCK_THEMES_ADMIN } from './product-config-fixtures';
import { MOCK_COUPONS, MOCK_KYC_ADMIN } from './promo-kyc-fixtures';
import {
  MOCK_DISCIPLINES,
  MOCK_EXERCISES,
  MOCK_FACTORS,
  MOCK_FACTOR_CATEGORIES,
  MOCK_FAQS,
  MOCK_INTENSITY_METRICS,
  MOCK_INTENSITY_ZONES,
  MOCK_METRIC_UNIT_DEFINITIONS,
  MOCK_SPORTS,
  MOCK_SUPPORTED_LOCALES,
} from './sports-catalog-fixtures';
import {
  MOCK_USERS_DATASET,
  getMockUserDetail,
  getMockUserProfileTab,
  getMockUserRoleAssignments,
} from './users-fixtures';

// Espejo de CatalogCode.Slugify del backend: el `code` es identidad estable, no
// presentacion. Se deriva del nombre solo al crear; renombrar NO lo mueve.
function slugifyCatalogCode(name: string): string {
  return name
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Espejo de `SportColorInput.Validate` del backend (SportsCatalog/Application/
 * Sports/Shared/SportColorInput.cs). Son TRES lecturas, no dos, y el mock las
 * distingue todas a propósito: si aquí colapsáramos "omitido" y "vaciado" en el
 * mismo caso, los tests dejarían de medir la realidad y solo confirmarían que el
 * mock hace lo que el mock hace.
 *
 *   ausente o null → `omitted`: el operador no habla del color.
 *   cadena vacía   → `cleared`: quítale el color.
 *   `#RRGGBB`      → `valid`: sustitúyelo (se persiste en MAYÚSCULAS).
 *   cualquier otra → `invalid`: 400 `sport_color_invalid`.
 */
export function readMockSportColor(
  value: unknown,
):
  | { state: 'omitted' }
  | { state: 'cleared' }
  | { state: 'valid'; colorHex: string }
  | { state: 'invalid' } {
  if (value === undefined || value === null) return { state: 'omitted' };
  if (typeof value !== 'string') return { state: 'invalid' };
  const trimmed = value.trim();
  if (trimmed === '') return { state: 'cleared' };
  if (!/^#[0-9a-fA-F]{6}$/.test(trimmed)) return { state: 'invalid' };
  return { state: 'valid', colorHex: trimmed.toUpperCase() };
}

const API = getApiBaseUrl();

const BACKOFFICE_ADMIN_ROLE_CODES = new Set([
  'super_admin',
  'platform_admin',
  'compliance_officer',
  'dpo',
  'media_ops',
  'partner_ops',
  'sales_internal',
]);

function normalizeBackofficeRoleCode(roleCode: unknown): string | null {
  if (typeof roleCode !== 'string') return null;
  const normalized = roleCode.trim().toLowerCase();
  return normalized && BACKOFFICE_ADMIN_ROLE_CODES.has(normalized) ? normalized : null;
}

function insertMockAdministrator(body: {
  email?: string;
  username?: string;
  password?: string;
  roleCode?: string;
}) {
  const email = body.email?.trim().toLowerCase() ?? '';
  const username = body.username?.trim().toLowerCase() ?? '';
  const password = body.password?.trim() ?? '';
  if (!email || !username || !password) {
    return { error: 'invalid', status: 400 as const };
  }

  const roleCode = normalizeBackofficeRoleCode(body.roleCode) ?? 'platform_admin';
  const currentActorRole = useAdminPermissionStore.getState().role;
  if (roleCode === 'super_admin' && currentActorRole !== 'super_admin') {
    return {
      error: {
        ok: false,
        code: 'forbidden_super_admin_creation',
        message: 'Solo un super_admin puede crear otro super_admin.',
      },
      status: 403 as const,
    };
  }

  const duplicateEmail = MOCK_USERS_DATASET.some((user) => user.email === email);
  const duplicateUsername = MOCK_USERS_DATASET.some((user) => user.name.toLowerCase() === username);
  if (duplicateEmail) {
    return {
      error: {
        ok: false,
        code: 'duplicate_email',
        message: 'El email ya existe.',
      },
      status: 409 as const,
    };
  }
  if (duplicateUsername) {
    return {
      error: {
        ok: false,
        code: 'duplicate_username',
        message: 'El username ya existe.',
      },
      status: 409 as const,
    };
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const displayName = username
    .split(/[._\-\s]+/g)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ');
  const datasetUser = {
    id,
    email,
    name: displayName || username,
    avatarUrl: null,
    roles: [roleCode],
    plan: 'free',
    country: 'ES',
    isActive: true,
    is2faEnabled: false,
    kycStatus: 'na' as const,
    hasActiveSession: false,
    lastLoginAt: null,
    createdAt,
  };

  MOCK_USERS_DATASET.unshift(datasetUser);
  return {
    userId: datasetUser.id,
    email: datasetUser.email,
    username,
    accountStatus: 'active',
    emailVerified: true,
    createdAt: datasetUser.createdAt,
    updatedAt: datasetUser.createdAt,
    assignments: datasetUser.roles.map((assignmentRoleCode, index) => ({
      id: `${datasetUser.id}-assignment-${index}`,
      roleCode: assignmentRoleCode,
      isVerified: true,
      isActive: true,
    })),
  };
}

const intensityZoneStore = new Map(
  MOCK_INTENSITY_ZONES.map((view) => [view.disciplineId, structuredClone(view)] as const),
);

function buildIntensityZonesView(disciplineId: string) {
  const current = intensityZoneStore.get(disciplineId);
  if (!current) return null;
  const discipline = MOCK_DISCIPLINES.find((item) => item.id === disciplineId);
  const metrics = MOCK_INTENSITY_METRICS.filter((metric) =>
    discipline?.metricIds.includes(metric.id),
  )
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((metric) => ({
      id: metric.id,
      name: metric.name,
      measureType: metric.measure,
    }));
  return { ...structuredClone(current), metrics };
}

function saveIntensityZones(
  disciplineId: string,
  zones: (typeof MOCK_INTENSITY_ZONES)[number]['zones'],
) {
  const current = intensityZoneStore.get(disciplineId);
  if (!current) return;
  intensityZoneStore.set(disciplineId, {
    ...current,
    zones: structuredClone(zones),
  });
}

function formatZoneLabel(zoneNumber: unknown, subzoneCode: unknown): string {
  const number = String(zoneNumber ?? '').trim();
  const subzone = String(subzoneCode ?? '')
    .trim()
    .slice(0, 1)
    .toUpperCase();
  return number ? `Z${number}${subzone}` : 'Z?';
}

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

// ─── Magic-link tokens · Map token→email (efímero hasta /verify) ──────
const magicLinkTokens = new Map<string, { email: string; createdAt: number }>();
const MAGIC_LINK_TOKEN_TTL_MS = 15 * 60 * 1000;

function issueMagicLinkToken(email: string): string {
  const token = `mock-magic-link-${crypto.randomUUID()}`;
  magicLinkTokens.set(token, { email, createdAt: Date.now() });
  return token;
}

function consumeMagicLinkToken(token: string): { email: string } | null {
  const rec = magicLinkTokens.get(token);
  if (!rec) return null;
  if (Date.now() - rec.createdAt > MAGIC_LINK_TOKEN_TTL_MS) {
    magicLinkTokens.delete(token);
    return null;
  }
  magicLinkTokens.delete(token);
  return { email: rec.email };
}

// ─── Recovery tokens · Map token→email (efímero hasta /confirm) ──────
const recoveryTokens = new Map<string, { email: string; createdAt: number }>();
const RECOVERY_TOKEN_TTL_MS = 15 * 60 * 1000;

function issueRecoveryToken(email: string): string {
  const token = `mock-recovery-${crypto.randomUUID()}`;
  recoveryTokens.set(token, { email, createdAt: Date.now() });
  return token;
}

function peekRecoveryToken(token: string): { email: string } | null {
  const rec = recoveryTokens.get(token);
  if (!rec) return null;
  if (Date.now() - rec.createdAt > RECOVERY_TOKEN_TTL_MS) {
    recoveryTokens.delete(token);
    return null;
  }
  return { email: rec.email };
}

function consumeRecoveryToken(token: string): { email: string } | null {
  const rec = peekRecoveryToken(token);
  if (!rec) return null;
  recoveryTokens.delete(token);
  return rec;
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

type CatalogTranslationEntity =
  | 'sport'
  | 'discipline'
  | 'exercise'
  | 'metric'
  | 'factor'
  | 'training-factor-category';

interface CatalogTranslationRecord {
  locale: string;
  name: string;
  updatedAt: string;
}

const SOURCE_LOCALE = MOCK_SUPPORTED_LOCALES.find((locale) => locale.isSource)?.code ?? 'en';

const translationSortOrder = new Map(
  MOCK_SUPPORTED_LOCALES.map((locale, index) => [locale.code.toLowerCase(), index]),
);

const catalogTranslationStore: Record<
  CatalogTranslationEntity,
  Map<string, CatalogTranslationRecord>
> = {
  sport: new Map(),
  discipline: new Map(),
  exercise: new Map(),
  metric: new Map(),
  factor: new Map(),
  'training-factor-category': new Map(),
};

const sourceTranslationUpdatedAtStore: Record<CatalogTranslationEntity, Map<string, string>> = {
  sport: new Map(),
  discipline: new Map(),
  exercise: new Map(),
  metric: new Map(),
  factor: new Map(),
  'training-factor-category': new Map(),
};

function nowIso(): string {
  return new Date().toISOString();
}

function getCatalogCollection(entity: CatalogTranslationEntity) {
  switch (entity) {
    case 'sport':
      return MOCK_SPORTS;
    case 'discipline':
      return MOCK_DISCIPLINES;
    case 'exercise':
      return MOCK_EXERCISES;
    case 'metric':
      return MOCK_INTENSITY_METRICS;
    case 'factor':
      return MOCK_FACTORS;
    case 'training-factor-category':
      return MOCK_FACTOR_CATEGORIES;
  }
}

function getCatalogBaseEntity(entity: CatalogTranslationEntity, id: string) {
  return getCatalogCollection(entity).find((item) => item.id === id) ?? null;
}

function getCatalogTranslationView(entity: CatalogTranslationEntity, id: string) {
  const base = getCatalogBaseEntity(entity, id);
  if (!base) return null;

  const store = catalogTranslationStore[entity];
  const rows = [...store.values()].filter((item) => item.locale.toLowerCase() !== SOURCE_LOCALE);
  rows.sort((a, b) => {
    const orderA = translationSortOrder.get(a.locale.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    const orderB = translationSortOrder.get(b.locale.toLowerCase()) ?? Number.MAX_SAFE_INTEGER;
    return orderA - orderB || a.locale.localeCompare(b.locale);
  });

  const sourceUpdatedAt =
    sourceTranslationUpdatedAtStore[entity].get(id) ??
    [...store.values()].find((item) => item.locale.toLowerCase() === SOURCE_LOCALE)?.updatedAt ??
    nowIso();

  return {
    entityType: entity,
    entityId: id,
    items: [
      {
        entityType: entity,
        entityId: id,
        locale: SOURCE_LOCALE,
        isSource: true,
        name: base.name,
        updatedAt: sourceUpdatedAt,
      },
      ...rows.map((row) => ({
        entityType: entity,
        entityId: id,
        locale: row.locale,
        isSource: false,
        name: row.name,
        updatedAt: row.updatedAt,
      })),
    ],
  };
}

function upsertCatalogTranslation(
  entity: CatalogTranslationEntity,
  id: string,
  locale: string,
  body: { name?: string; sourceLocale?: string },
) {
  const base = getCatalogBaseEntity(entity, id);
  if (!base) return null;

  const normalizedLocale = locale.trim().toLowerCase();
  const store = catalogTranslationStore[entity];
  const updatedAt = nowIso();

  if (normalizedLocale === SOURCE_LOCALE) {
    if (typeof body.name === 'string' && body.name.trim()) {
      base.name = body.name.trim();
    }
    store.delete(SOURCE_LOCALE);
    sourceTranslationUpdatedAtStore[entity].set(id, updatedAt);
    return {
      entityType: entity,
      entityId: id,
      locale: SOURCE_LOCALE,
      isSource: true,
      name: base.name,
      updatedAt,
    };
  }

  const next = {
    locale: normalizedLocale,
    name: body.name?.trim() ?? base.name,
    updatedAt,
  };
  store.set(normalizedLocale, next);
  return {
    entityType: entity,
    entityId: id,
    locale: next.locale,
    isSource: false,
    name: next.name,
    updatedAt: next.updatedAt,
  };
}

function normalizeSupportedLocaleCode(locale: string): string {
  const trimmed = locale.trim().toLowerCase().replace(/_/g, '-');
  if (!trimmed) return '';
  return trimmed.split('-')[0] ?? '';
}

function csvEscape(value: unknown): string {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

function parseCsv(content: string): string[][] {
  const rows: string[][] = [];
  let delimiter = ';';
  const firstLine = content.split(/\r?\n/, 1)[0] ?? '';
  if (firstLine.includes(',') && !firstLine.includes(';')) {
    delimiter = ',';
  }

  let current = '';
  let row: string[] = [];
  let inQuotes = false;

  for (let i = 0; i < content.length; i += 1) {
    const char = content[i];
    const next = content[i + 1];
    if (char === '"') {
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (!inQuotes && char === delimiter) {
      row.push(current);
      current = '';
      continue;
    }
    if (!inQuotes && (char === '\n' || char === '\r')) {
      if (char === '\r' && next === '\n') {
        i += 1;
      }
      row.push(current);
      if (row.some((cell) => cell.length > 0)) {
        rows.push(row);
      }
      row = [];
      current = '';
      continue;
    }
    current += char;
  }
  row.push(current);
  if (row.some((cell) => cell.length > 0)) {
    rows.push(row);
  }

  return rows;
}

function buildCsv(headers: string[], rows: string[][]): string {
  return [headers, ...rows].map((row) => row.map((cell) => csvEscape(cell)).join(';')).join('\r\n');
}

function csvResponse(fileName: string, headers: string[], rows: string[][]) {
  return HttpResponse.text(buildCsv(headers, rows), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${fileName}"`,
    },
  });
}

function getSelectedLocales(request: Request): string[] {
  const url = new URL(request.url);
  const locales = url.searchParams.getAll('locales');
  return locales.length ? locales : MOCK_SUPPORTED_LOCALES.map((locale) => locale.code);
}

function buildCatalogTranslationExportRows(
  entity: CatalogTranslationEntity,
  selectedLocales: string[],
): string[][] {
  return getCatalogCollection(entity).map((item) => {
    const view = getCatalogTranslationView(entity, item.id);
    const baseValue = view?.items[0]?.name ?? item.name;
    return [
      item.id,
      baseValue,
      ...selectedLocales.map(
        (locale) => view?.items.find((translation) => translation.locale === locale)?.name ?? '',
      ),
    ];
  });
}

function getCatalogHeaders(catalogType: string): string[] | null {
  switch (catalogType) {
    case 'sports':
      return ['ID', 'name'];
    case 'disciplines':
      return ['ID', 'sport_id', 'sport_name', 'name', 'exercise_ids', 'exercise_names'];
    case 'exercises':
      return [
        'ID',
        'sport_id',
        'sport_name',
        'name',
        'required_factor_ids',
        'required_factor_names',
      ];
    case 'factors':
      return [
        'ID',
        'category_id',
        'category_name',
        'name',
        'applicable_sport_ids',
        'applicable_sport_names',
      ];
    case 'training-factor-categories':
      return ['ID', 'name'];
    default:
      return null;
  }
}

function exportCatalogRows(catalogType: string): string[][] {
  switch (catalogType) {
    case 'sports':
      return MOCK_SPORTS.map((s) => [s.id, s.name]);
    case 'disciplines':
      return MOCK_DISCIPLINES.map((d) => {
        const sport = MOCK_SPORTS.find((s) => s.id === d.sportId);
        const exercises = d.exerciseIds
          .map((id) => MOCK_EXERCISES.find((e) => e.id === id)?.name ?? '')
          .filter(Boolean);
        return [
          d.id,
          d.sportId,
          sport?.name ?? '',
          d.name,
          d.exerciseIds.join(';'),
          exercises.join(';'),
        ];
      });
    case 'exercises':
      return MOCK_EXERCISES.map((e) => {
        const sport = MOCK_SPORTS.find((s) => s.id === e.sportId);
        const factors = e.requiredFactorIds
          .map((id) => MOCK_FACTORS.find((f) => f.id === id)?.name ?? '')
          .filter(Boolean);
        return [
          e.id,
          e.sportId,
          sport?.name ?? '',
          e.name,
          e.requiredFactorIds.join(';'),
          factors.join(';'),
        ];
      });
    case 'factors':
      return MOCK_FACTORS.map((f) => {
        const category = MOCK_FACTOR_CATEGORIES.find((c) => c.id === f.categoryId);
        const sports = f.applicableSportIds
          .map((id) => MOCK_SPORTS.find((s) => s.id === id)?.name ?? '')
          .filter(Boolean);
        return [
          f.id,
          f.categoryId,
          category?.name ?? '',
          f.name,
          f.applicableSportIds.join(';'),
          sports.join(';'),
        ];
      });
    case 'training-factor-categories':
      return MOCK_FACTOR_CATEGORIES.map((c) => [c.id, c.name]);
    default:
      return [];
  }
}

// ─── HANDLERS ───────────────────────────────────────────────────────

export const adminAuthHandlers = [
  // ─── API-POST-auth-admin-login ───────────────────────────────────
  http.post(`${API}/backoffice/auth/login`, async ({ request }) => {
    const body = (await request.json()) as {
      email?: string;
      password?: string;
      remember?: boolean;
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

  // ─── API-POST-auth-admin-magic-link ───────────────────────────────
  http.post(`${API}/backoffice/auth/magic-link`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      email?: string;
    } | null;

    const email = body?.email?.trim();
    const user = email ? findMockAdmin(email) : null;
    const allowed = canRequestBackofficeMagicLink(user);

    if (!email || !user || !allowed) {
      return HttpResponse.json(
        {
          sent: false,
        },
        { status: 200 },
      );
    }

    const verificationToken = issueMagicLinkToken(user.email);

    return HttpResponse.json({
      sent: true,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
      cooldownSeconds: 60,
      verificationToken,
    });
  }),
  // ─── API-POST-auth-admin-recovery-request ───────────────────────
  http.post(`${API}/backoffice/auth/recovery/request`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      email?: string;
    } | null;

    const email = body?.email?.trim();
    if (!email) {
      return HttpResponse.json(
        {
          ok: false,
          code: 'invalid_request',
          message: 'Solicitud inválida.',
        },
        { status: 400 },
      );
    }

    // Anti-enumeración: la UI no distingue si existe la cuenta o si tiene acceso.
    const user = findMockAdmin(email);
    const allowed = canRequestBackofficeMagicLink(user);
    if (!user || !allowed) {
      return HttpResponse.json({ ok: true });
    }

    const verificationToken = issueRecoveryToken(user.email);
    const response: { ok: true; verificationToken?: string } = { ok: true };
    if (process.env.NEXT_PUBLIC_MOCK_API === 'true') {
      response.verificationToken = verificationToken;
    }
    return HttpResponse.json(response);
  }),
  // ─── API-POST-auth-admin-recovery-verify ─────────────────────────
  http.post(`${API}/backoffice/auth/recovery/verify`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      token?: string;
    } | null;

    const token = body?.token?.trim();
    if (!token) {
      return HttpResponse.json(
        {
          valid: false,
          errorCode: 'reset_token_invalid',
          errorMessage: 'El enlace de recuperación no es válido.',
        },
        { status: 401 },
      );
    }

    const rec = peekRecoveryToken(token);
    if (!rec) {
      return HttpResponse.json(
        {
          valid: false,
          errorCode: 'reset_token_expired',
          errorMessage: 'El enlace de recuperación ha caducado.',
        },
        { status: 401 },
      );
    }

    return HttpResponse.json({
      valid: true,
      email: rec.email,
    });
  }),
  // ─── API-POST-auth-admin-recovery-confirm ──────────────────────────
  http.post(`${API}/backoffice/auth/recovery/confirm`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      token?: string;
      newPassword?: string;
    } | null;

    const token = body?.token?.trim();
    const newPassword = body?.newPassword?.trim() ?? '';
    if (!token || !newPassword) {
      return HttpResponse.json(
        {
          ok: false,
          errorCode: 'invalid_request',
          errorMessage: 'Solicitud inválida.',
        },
        { status: 400 },
      );
    }

    if (
      newPassword.length < 12 ||
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/\d/.test(newPassword) ||
      !/[^\w\s]/.test(newPassword)
    ) {
      return HttpResponse.json(
        {
          ok: false,
          errorCode: 'password_invalid',
          errorMessage: 'La contraseña no cumple la política mínima.',
        },
        { status: 400 },
      );
    }

    const rec = consumeRecoveryToken(token);
    if (!rec) {
      return HttpResponse.json(
        {
          ok: false,
          errorCode: 'reset_token_invalid',
          errorMessage: 'El enlace de recuperación no es válido o ya se usó.',
        },
        { status: 401 },
      );
    }

    return HttpResponse.json({ ok: true });
  }),
  // ─── API-POST-auth-admin-magic-link-verify ─────────────────────────
  http.post(`${API}/backoffice/auth/magic-link/verify`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      token?: string;
    } | null;

    const token = body?.token?.trim();
    const rec = token ? consumeMagicLinkToken(token) : null;
    const user = rec ? findMockAdmin(rec.email) : null;
    const allowed = canRequestBackofficeMagicLink(user);

    if (!token || !rec || !user || !allowed) {
      return HttpResponse.json(
        {
          errorCode: 'invalid_magic_link',
          errorMessage: 'Acceso no válido.',
        },
        { status: 401 },
      );
    }

    const challenge = issueChallenge(user.email);

    return HttpResponse.json({
      ok: true,
      requires_2fa: true,
      challenge,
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

  // ─── API-POST-backoffice-administrators ────────────────────────
  http.post(`${API}/backoffice/administrators`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      email?: string;
      username?: string;
      password?: string;
      roleCode?: string;
    } | null;

    const result = insertMockAdministrator(body ?? {});
    if ('status' in result) {
      return HttpResponse.json(result.error, { status: result.status });
    }

    return HttpResponse.json(result, { status: 200 });
  }),

  // ─── API-GET-admin-users · ESPEJO del endpoint REAL lean (UserCatalogView[]) ──
  // El BackofficeApi real (ListUsers) devuelve un ARRAY de UserCatalogView paginado
  // por skip/take y filtrado por status (AccountStatus) y roleCode. Este handler
  // refleja esa MISMA shape para que `fetchAdminUserList` tenga un único camino de
  // parseo en mock y en real. El dataset rico (MOCK_USERS_DATASET) se proyecta a la
  // shape lean; los campos extra (plan/país/KYC/2FA/lastLogin) no viajan, igual que
  // en el backend real (pendientes del ticket de enriquecido BE).
  http.get(`${API}/backoffice/users`, ({ request }) => {
    const url = new URL(request.url);
    const skip = Math.max(0, Number(url.searchParams.get('skip') ?? 0));
    const take = Math.min(100, Number(url.searchParams.get('take') ?? 50));
    const status = url.searchParams.get('status'); // AccountStatus del backend
    const roleCode = url.searchParams.get('roleCode');

    const filtered = MOCK_USERS_DATASET.filter((u) => {
      // El backend acepta status case-insensitive; el contrato envía 'Active'/
      // 'PendingEmailVerification'. Casamos también lowercase por robustez.
      const s = status?.toLowerCase();
      if (s === 'active' && !u.isActive) return false;
      if (s === 'pendingemailverification' && u.isActive) return false;
      if (roleCode && !u.roles.includes(roleCode)) return false;
      return true;
    });

    const rows = filtered.slice(skip, skip + take).map((u) => ({
      userId: u.id,
      email: u.email,
      username: u.name,
      // Espejo del backend: AccountStatus serializado en minúsculas.
      accountStatus: u.isActive ? 'active' : 'pendingdeletion',
      emailVerified: true,
      createdAt: u.createdAt,
      updatedAt: u.createdAt,
      hasActiveSession: u.lastLoginAt !== null,
      lastLoginAt: u.lastLoginAt ?? null,
      assignments: u.roles.map((code, i) => ({
        id: `${u.id}-role-${i}`,
        roleCode: code,
        isVerified: true,
        isActive: true,
      })),
    }));

    return HttpResponse.json(rows);
  }),

  // ─── API-GET-admin-users-:id (drawer detail) ──────────────────
  http.get(`${API}/backoffice/users/:id/profile`, ({ params }) => {
    const profile = getMockUserProfileTab(params.id as string);
    if (!profile) {
      return HttpResponse.json({ ok: false, code: 'not_found' }, { status: 404 });
    }
    return HttpResponse.json(profile);
  }),

  http.get(`${API}/backoffice/users/:id/roles`, ({ params }) => {
    const roles = getMockUserRoleAssignments(params.id as string);
    if (!roles) {
      return HttpResponse.json({ ok: false, code: 'not_found' }, { status: 404 });
    }
    return HttpResponse.json(roles);
  }),

  http.get(`${API}/backoffice/users/:id`, ({ params }) => {
    const detail = getMockUserDetail(params.id as string);
    if (!detail) {
      return HttpResponse.json({ ok: false, code: 'not_found' }, { status: 404 });
    }
    return HttpResponse.json(detail);
  }),

  http.get(`${API}/backoffice/users/:id/subscriptions`, ({ params }) => {
    const userId = params.id as string;
    const subscriptions = MOCK_BILLING_ADMIN.subscriptions.filter((s) => s.userId === userId);
    return HttpResponse.json({
      userId,
      subscriptions,
    });
  }),

  http.get(`${API}/backoffice/users/:id/devices`, ({ params }) => {
    const userId = params.id as string;
    return HttpResponse.json([
      {
        id: '11111111-2222-3333-4444-555555555555',
        userId,
        deviceId: 'dev_mock_iphone_16_pro',
        deviceType: 'mobile',
        platform: 'iOS',
        browser: 'Safari',
        userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15',
        isStandalone: true,
        installedAt: '2026-08-15T09:12:00.000Z',
        installationSource: 'pwa_prompt',
        screenResolution: '393x852 @ 3x',
        language: 'es-ES',
        timeZone: 'Europe/Madrid',
        firstSeenAt: '2026-08-14T18:40:00.000Z',
        linkedAt: '2026-08-15T09:15:00.000Z',
        lastSeenAt: new Date().toISOString(),
        pushEndpoint: 'https://fcm.googleapis.com/fcm/send/mock-token-iphone',
        createdAt: '2026-08-14T18:40:00.000Z',
        updatedAt: new Date().toISOString(),
      },
    ]);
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
  http.post(`${API}/backoffice/users/:id/2fa/reset`, () => HttpResponse.json({ ok: true })),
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
  http.post(`${API}/backoffice/users/bulk`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      user_ids?: string[];
      action?: string;
    } | null;
    if (!body || !Array.isArray(body.user_ids) || body.user_ids.length === 0) {
      return HttpResponse.json({ ok: false, code: 'empty_user_ids' }, { status: 400 });
    }
    if (
      body.action !== 'suspend' &&
      body.action !== 'reactivate' &&
      body.action !== 'broadcast_inapp' &&
      body.action !== 'export_segment' &&
      body.action !== 'tag'
    ) {
      return HttpResponse.json({ ok: false, code: 'unsupported_action' }, { status: 400 });
    }
    return HttpResponse.json({ ok: true });
  }),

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

  // ─── R025.C05 Audit log list (EJ-09 · shape REAL · array directo) ──────
  // Path real BackofficeApi: GET /api/v1/backoffice/audits. Sin query params ni
  // wrapper de paginación: devuelve el array completo de AuditLogView. El visor
  // filtra/busca en cliente. Flip a real: `audits` en REAL_BACKOFFICE_MODULES.
  http.get(`${API}/backoffice/audits`, () => HttpResponse.json(MOCK_AUDIT_LOG)),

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
  http.get(`${API}/backoffice/notifications/templates/types`, () =>
    HttpResponse.json(MOCK_NOTIFICATION_TEMPLATE_TYPES),
  ),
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
      decision?: string;
    } | null;
    const ref = MOCK_BILLING_ADMIN.refunds.find((r) => r.id === params.id);
    if (ref && body?.decision) {
      ref.status = body.decision === 'approve' ? 'approved' : 'rejected';
    }
    return HttpResponse.json({ ok: true });
  }),
  http.post(`${API}/backoffice/billing/subscriptions/:id/override`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      newPlan?: BillingPlan;
    } | null;
    const sub = MOCK_BILLING_ADMIN.subscriptions.find((s) => s.id === params.id);
    if (sub && body?.newPlan) {
      sub.plan = body.newPlan;
    }
    return HttpResponse.json({ ok: true });
  }),
  http.post(
    `${API}/backoffice/billing/users/:userId/subscriptions/grant`,
    async ({ params, request }) => {
      const userId = params.userId as string;
      const body = (await request.json().catch(() => null)) as {
        plan?: BillingPlan;
        reason?: string;
      } | null;
      const user = MOCK_USERS_DATASET.find((u) => u.id === userId);
      const userEmail = user?.email ?? `usuario_${userId.slice(0, 8)}@example.com`;
      const newSub = {
        id: `sub-${Date.now()}`,
        userId,
        userEmail,
        plan: (body?.plan ?? 'athlete_premium') as BillingPlan,
        status: 'active' as const,
        mrrEur: 0,
        startedAt: new Date().toISOString(),
        renewsAt: new Date(Date.now() + 365 * 86400000).toISOString(),
        cancelledAt: null,
      };
      MOCK_BILLING_ADMIN.subscriptions.unshift(newSub);
      MOCK_BILLING_ADMIN.metrics.activeSubscriptions += 1;
      return HttpResponse.json({ ok: true, subscription: newSub });
    },
  ),
  http.get(`${API}/backoffice/billing/plans`, () => HttpResponse.json(MOCK_SUBSCRIPTION_PLANS)),
  http.put(`${API}/backoffice/billing/plans/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const idx = MOCK_SUBSCRIPTION_PLANS.findIndex(
      (p: SubscriptionPlanCatalogItem) => p.id === params.id,
    );
    if (idx === -1) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    const updated = { ...MOCK_SUBSCRIPTION_PLANS[idx], ...body };
    MOCK_SUBSCRIPTION_PLANS[idx] = updated as (typeof MOCK_SUBSCRIPTION_PLANS)[0];
    return HttpResponse.json(updated);
  }),
  http.post(`${API}/backoffice/billing/plans`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    if (!body?.code || !body?.name) {
      return HttpResponse.json({ error: 'name_and_code_required' }, { status: 400 });
    }
    const newPlan = {
      id: `plan-${Date.now()}`,
      activeSubscribersCount: 0,
      monthlyPriceEur: 0,
      yearlyPriceEur: 0,
      currency: 'EUR',
      isActive: true,
      stripePriceIdMonthly: null,
      stripePriceIdYearly: null,
      description: '',
      category: 'athlete' as const,
      features: [],
      maxClients: null,
      ...body,
    };
    MOCK_SUBSCRIPTION_PLANS.push(newPlan as unknown as SubscriptionPlanCatalogItem);
    return HttpResponse.json(newPlan, { status: 201 });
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
      validForPlans?: string[] | null;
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
      validForPlans: (body.validForPlans as BillingPlan[] | null) ?? null,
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
      validForPlans?: string[] | null;
    } | null;
    const idx = MOCK_COUPONS.findIndex((c) => c.id === params.id);
    const current = MOCK_COUPONS[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    const updated = {
      ...current,
      ...(body?.code !== undefined ? { code: body.code.trim().toUpperCase() } : {}),
      ...(body?.discountType !== undefined
        ? {
            discountType: body.discountType === 1 ? ('Percent' as const) : ('Amount' as const),
          }
        : {}),
      ...(body?.discountValue !== undefined ? { discountValue: body.discountValue } : {}),
      ...(body?.startsOn !== undefined ? { startsOn: body.startsOn } : {}),
      ...(body?.expiresOn !== undefined ? { expiresOn: body.expiresOn } : {}),
      ...(body?.maxRedemptions !== undefined ? { maxRedemptions: body.maxRedemptions } : {}),
      ...(body?.isActive !== undefined ? { isActive: body.isActive } : {}),
      ...(body?.validForPlans !== undefined
        ? { validForPlans: body.validForPlans as BillingPlan[] }
        : {}),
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
  http.get(`${API}/backoffice/sports-catalog/metrics`, () =>
    HttpResponse.json(MOCK_INTENSITY_METRICS),
  ),
  http.get(`${API}/backoffice/sports-catalog/metrics/unit-definitions`, () =>
    HttpResponse.json(MOCK_METRIC_UNIT_DEFINITIONS),
  ),
  http.get(`${API}/backoffice/sports-catalog/metrics/volume`, ({ request }) => {
    const url = new URL(request.url);
    const durationSeconds = Number(url.searchParams.get('durationSeconds'));
    const unitValue = Number(url.searchParams.get('unitValue'));
    const unitCode = String(url.searchParams.get('unitCode') ?? '').trim();

    if (!durationSeconds || !unitValue || !unitCode) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }

    switch (unitCode) {
      case 'm_per_s':
        return HttpResponse.json({
          volume: unitValue * durationSeconds,
          volumeUnit: 'm',
        });
      case 'km_per_h':
        return HttpResponse.json({
          volume: (unitValue * durationSeconds * 1000) / 3600,
          volumeUnit: 'm',
        });
      case 'min_per_100m':
      case 'm/100m':
        return HttpResponse.json({
          volume: (durationSeconds * 100) / (unitValue * 60),
          volumeUnit: 'm',
        });
      case 'rpm':
        return HttpResponse.json(
          {
            errorCode: 'metric_volume_not_defined',
            errorMessage: 'La unidad indicada no tiene volumen definido.',
          },
          { status: 400 },
        );
      default:
        return HttpResponse.json(
          {
            errorCode: 'metric_unit_not_found',
            errorMessage: 'No se ha encontrado la unidad indicada.',
          },
          { status: 400 },
        );
    }
  }),
  http.get(
    `${API}/backoffice/sports-catalog/disciplines/:disciplineId/intensity-zones`,
    ({ params }) => {
      const view = buildIntensityZonesView(String(params.disciplineId));
      if (!view) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
      return HttpResponse.json(view);
    },
  ),
  http.put(
    `${API}/backoffice/sports-catalog/disciplines/:disciplineId/intensity-zones`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        zones?: Array<{
          zoneNumber?: number;
          subzoneCode?: string | null;
          metricValues?: Array<{
            metricId?: string;
            lowerValue?: number;
            upperValue?: number;
          }>;
        }>;
      } | null;
      const disciplineId = String(params.disciplineId);
      const view = buildIntensityZonesView(disciplineId);
      if (!view) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
      if (!body?.zones) return HttpResponse.json({ error: 'invalid' }, { status: 400 });

      const zones = body.zones.map((zone, index) => ({
        id: crypto.randomUUID(),
        sequenceOrder: index,
        zoneNumber: Number(zone.zoneNumber),
        subzoneCode: zone.subzoneCode?.trim()
          ? zone.subzoneCode.trim().slice(0, 1).toUpperCase()
          : null,
        label: formatZoneLabel(zone.zoneNumber, zone.subzoneCode),
        metricValues: (zone.metricValues ?? []).map((metricValue) => ({
          metricId: String(metricValue.metricId),
          lowerValue: Number(metricValue.lowerValue),
          upperValue: Number(metricValue.upperValue),
        })),
      }));
      saveIntensityZones(disciplineId, zones);
      return HttpResponse.json(buildIntensityZonesView(disciplineId));
    },
  ),
  http.get(`${API}/backoffice/sports-catalog/exercises`, () => HttpResponse.json(MOCK_EXERCISES)),
  http.get(`${API}/backoffice/sports-catalog/factors`, () => HttpResponse.json(MOCK_FACTORS)),
  http.get(`${API}/backoffice/sports-catalog/faqs`, ({ request }) => {
    const url = new URL(request.url);
    const category = url.searchParams.get('category');
    const locale = url.searchParams.get('locale');
    const isActiveStr = url.searchParams.get('isActive');
    const q = url.searchParams.get('q')?.toLowerCase();

    let items = [...MOCK_FAQS];
    if (category) {
      items = items.filter((f) => f.category === category);
    }
    if (locale) {
      items = items.filter((f) => f.locale === locale);
    }
    if (isActiveStr !== null && isActiveStr !== undefined) {
      const active = isActiveStr === 'true';
      items = items.filter((f) => f.isActive === active);
    }
    if (q) {
      items = items.filter(
        (f) => f.question.toLowerCase().includes(q) || f.answer.toLowerCase().includes(q),
      );
    }
    return HttpResponse.json(items);
  }),
  http.get(`${API}/backoffice/sports-catalog/faqs/:id`, ({ params }) => {
    const item = MOCK_FAQS.find((f) => f.id === params.id);
    if (!item) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    return HttpResponse.json(item);
  }),
  http.post(`${API}/backoffice/sports-catalog/faqs`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const newItem = {
      id: crypto.randomUUID(),
      category: String(body.category ?? 'cuenta'),
      question: String(body.question ?? ''),
      answer: String(body.answer ?? ''),
      locale: String(body.locale ?? 'es'),
      sortOrder: Number(body.sortOrder ?? 0),
      isActive: Boolean(body.isActive ?? true),
      views: 0,
      helpfulVotes: 0,
      notHelpfulVotes: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    MOCK_FAQS.push(newItem);
    return HttpResponse.json(newItem, { status: 201 });
  }),
  http.put(`${API}/backoffice/sports-catalog/faqs/:id`, async ({ params, request }) => {
    const existing = MOCK_FAQS.find((f) => f.id === params.id);
    if (!existing) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const updated = {
      ...existing,
      category: String(body.category ?? existing.category),
      question: String(body.question ?? existing.question),
      answer: String(body.answer ?? existing.answer),
      locale: String(body.locale ?? existing.locale),
      sortOrder: Number(body.sortOrder ?? existing.sortOrder),
      isActive: typeof body.isActive === 'boolean' ? body.isActive : existing.isActive,
      updatedAt: new Date().toISOString(),
    };
    const idx = MOCK_FAQS.findIndex((f) => f.id === params.id);
    if (idx !== -1) MOCK_FAQS[idx] = updated;
    return HttpResponse.json(updated);
  }),
  http.put(`${API}/backoffice/sports-catalog/faqs/:id/active`, async ({ params, request }) => {
    const existing = MOCK_FAQS.find((f) => f.id === params.id);
    if (!existing) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    const body = (await request.json().catch(() => ({}))) as {
      isActive?: boolean;
    };
    existing.isActive = Boolean(body.isActive);
    existing.updatedAt = new Date().toISOString();
    return HttpResponse.json(existing);
  }),
  http.delete(`${API}/backoffice/sports-catalog/faqs/:id`, ({ params }) => {
    const index = MOCK_FAQS.findIndex((f) => f.id === params.id);
    if (index === -1) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    MOCK_FAQS.splice(index, 1);
    return HttpResponse.json({ success: true });
  }),
  http.get(`${API}/backoffice/sports-catalog/training-factor-categories`, () =>
    HttpResponse.json(MOCK_FACTOR_CATEGORIES),
  ),
  http.get(`${API}/backoffice/sports-catalog/locales`, () =>
    HttpResponse.json({ items: MOCK_SUPPORTED_LOCALES }),
  ),
  http.post(`${API}/backoffice/sports-catalog/locales`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      code?: string;
      label?: string;
      fallbackLocale?: string | null;
      isActive?: boolean;
      isSource?: boolean;
      sortOrder?: number;
    } | null;

    const code = normalizeSupportedLocaleCode(body?.code ?? '');
    const label = body?.label?.trim();
    if (!code || !label || typeof body?.sortOrder !== 'number') {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }

    if (MOCK_SUPPORTED_LOCALES.some((locale) => locale.code.toLowerCase() === code.toLowerCase())) {
      return HttpResponse.json({ error: 'already_exists' }, { status: 409 });
    }

    const fallbackLocale = normalizeSupportedLocaleCode(body.fallbackLocale ?? '');
    if (
      fallbackLocale &&
      !MOCK_SUPPORTED_LOCALES.some(
        (locale) => locale.code.toLowerCase() === fallbackLocale.toLowerCase(),
      )
    ) {
      return HttpResponse.json({ error: 'fallback_not_found' }, { status: 400 });
    }

    if (body.isSource && MOCK_SUPPORTED_LOCALES.some((locale) => locale.isSource)) {
      return HttpResponse.json({ error: 'source_already_exists' }, { status: 400 });
    }

    const locale = {
      code,
      label,
      fallbackLocale: body.isSource ? null : fallbackLocale || null,
      isActive: body.isSource ? true : Boolean(body.isActive),
      isSource: Boolean(body.isSource),
      sortOrder: body.sortOrder,
    };
    MOCK_SUPPORTED_LOCALES.push(locale);
    return HttpResponse.json(locale, { status: 201 });
  }),
  http.put(`${API}/backoffice/sports-catalog/locales/:code`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      label?: string;
      fallbackLocale?: string | null;
      isActive?: boolean;
      isSource?: boolean;
      sortOrder?: number;
    } | null;

    const normalizedCode = normalizeSupportedLocaleCode(String(params.code));
    const idx = MOCK_SUPPORTED_LOCALES.findIndex(
      (locale) => locale.code.toLowerCase() === normalizedCode.toLowerCase(),
    );
    const current = MOCK_SUPPORTED_LOCALES[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (!body?.label?.trim() || typeof body.sortOrder !== 'number') {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }

    const fallbackLocale = normalizeSupportedLocaleCode(body.fallbackLocale ?? '');
    if (fallbackLocale && fallbackLocale.toLowerCase() === current.code.toLowerCase()) {
      return HttpResponse.json({ error: 'fallback_invalid' }, { status: 400 });
    }
    if (
      fallbackLocale &&
      !MOCK_SUPPORTED_LOCALES.some(
        (locale) => locale.code.toLowerCase() === fallbackLocale.toLowerCase(),
      )
    ) {
      return HttpResponse.json({ error: 'fallback_not_found' }, { status: 400 });
    }

    if (body.isSource) {
      const existingSource = MOCK_SUPPORTED_LOCALES.find(
        (locale) => locale.isSource && locale.code.toLowerCase() !== current.code.toLowerCase(),
      );
      if (existingSource) {
        return HttpResponse.json({ error: 'source_already_exists' }, { status: 400 });
      }
    }

    const updated = {
      ...current,
      label: body.label.trim(),
      fallbackLocale: body.isSource ? null : fallbackLocale || null,
      isActive: body.isSource ? true : Boolean(body.isActive),
      isSource: Boolean(body.isSource),
      sortOrder: body.sortOrder,
    };
    MOCK_SUPPORTED_LOCALES[idx] = updated;
    return HttpResponse.json(updated);
  }),
  http.put(`${API}/backoffice/sports-catalog/locales/:code/disable`, ({ params }) => {
    const normalizedCode = normalizeSupportedLocaleCode(String(params.code));
    const idx = MOCK_SUPPORTED_LOCALES.findIndex(
      (locale) => locale.code.toLowerCase() === normalizedCode.toLowerCase(),
    );
    const current = MOCK_SUPPORTED_LOCALES[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (current.isSource) {
      return HttpResponse.json({ error: 'source_cannot_be_disabled' }, { status: 400 });
    }
    const updated = { ...current, isActive: false, isSource: false };
    MOCK_SUPPORTED_LOCALES[idx] = updated;
    return HttpResponse.json(updated);
  }),
  http.get(`${API}/backoffice/sports-catalog/catalog-templates/:catalogType`, ({ params }) => {
    const headers = getCatalogHeaders(String(params.catalogType));
    if (!headers) return HttpResponse.json({ error: 'unsupported_catalog_type' }, { status: 400 });
    return csvResponse(`${String(params.catalogType)}.csv`, headers, []);
  }),
  http.get(`${API}/backoffice/sports-catalog/catalog-exports/:catalogType`, ({ params }) => {
    const headers = getCatalogHeaders(String(params.catalogType));
    if (!headers) return HttpResponse.json({ error: 'unsupported_catalog_type' }, { status: 400 });
    return csvResponse(
      `${String(params.catalogType)}.csv`,
      headers,
      exportCatalogRows(String(params.catalogType)),
    );
  }),
  http.post(
    `${API}/backoffice/sports-catalog/catalog-imports/:catalogType`,
    async ({ params, request }) => {
      const catalogType = String(params.catalogType);
      const headers = getCatalogHeaders(catalogType);
      if (!headers)
        return HttpResponse.json({ error: 'unsupported_catalog_type' }, { status: 400 });

      const formData = await request.formData();
      const file = formData.get('file');
      if (!(file instanceof File) || file.size === 0) {
        return HttpResponse.json(
          {
            errorCode: 'empty_file',
            errorMessage: 'The uploaded file is empty.',
          },
          { status: 400 },
        );
      }

      const parsed = parseCsv(await file.text());
      const [fileHeaders, ...dataRows] = parsed;
      if (!fileHeaders || fileHeaders.length === 0) {
        return HttpResponse.json(
          {
            errorCode: 'empty_csv',
            errorMessage: 'The CSV file does not contain any data rows.',
          },
          { status: 400 },
        );
      }

      const headerIndex = new Map(
        fileHeaders.map((header, index) => [header.trim().toLowerCase(), index]),
      );
      const get = (row: string[], name: string) => {
        const index = headerIndex.get(name.toLowerCase());
        return index === undefined ? '' : (row[index] ?? '').trim();
      };

      let createdRows = 0;
      let updatedRows = 0;

      for (const row of dataRows) {
        const id = get(row, 'ID');
        if (!id && catalogType !== 'sports' && catalogType !== 'training-factor-categories') {
          continue;
        }

        switch (catalogType) {
          case 'sports': {
            const name = get(row, 'name');
            if (!name) continue;
            const existing = MOCK_SPORTS.find((item) => item.id === id);
            if (existing) {
              existing.name = name;
              updatedRows += 1;
            } else {
              MOCK_SPORTS.push({
                id: id || nextCatalogId(),
                name,
                code: slugifyCatalogCode(name),
                type: 'Deportiva',
                colorHex: null,
                isActive: true,
              });
              createdRows += 1;
            }
            break;
          }
          case 'training-factor-categories': {
            const name = get(row, 'name');
            if (!name) continue;
            const existing = MOCK_FACTOR_CATEGORIES.find((item) => item.id === id);
            if (existing) {
              existing.name = name;
              updatedRows += 1;
            } else {
              MOCK_FACTOR_CATEGORIES.push({ id: id || nextCatalogId(), name });
              createdRows += 1;
            }
            break;
          }
          case 'disciplines': {
            const name = get(row, 'name');
            if (!name) continue;
            const sportId = get(row, 'sport_id');
            const exerciseIds = get(row, 'exercise_ids')
              .split(';')
              .map((value) => value.trim())
              .filter(Boolean);
            const metricIds = get(row, 'metric_ids')
              .split(';')
              .map((value: string) => value.trim())
              .filter(Boolean);
            const existing = MOCK_DISCIPLINES.find((item) => item.id === id);
            if (existing) {
              existing.name = name;
              if (sportId) existing.sportId = sportId;
              if (exerciseIds.length) existing.exerciseIds = exerciseIds;
              if (metricIds.length) existing.metricIds = metricIds;
              updatedRows += 1;
            } else {
              MOCK_DISCIPLINES.push({
                id: id || nextCatalogId(),
                name,
                code: slugifyCatalogCode(name),
                sportId: sportId || MOCK_SPORTS[0]?.id || '',
                exerciseIds,
                metricIds,
                isActive: true,
              });
              createdRows += 1;
            }
            break;
          }
          case 'exercises': {
            const name = get(row, 'name');
            if (!name) continue;
            const sportId = get(row, 'sport_id');
            const factorIds = get(row, 'required_factor_ids')
              .split(';')
              .map((value) => value.trim())
              .filter(Boolean);
            const existing = MOCK_EXERCISES.find((item) => item.id === id);
            if (existing) {
              existing.name = name;
              if (sportId) existing.sportId = sportId;
              if (factorIds.length) existing.requiredFactorIds = factorIds;
              updatedRows += 1;
            } else {
              MOCK_EXERCISES.push({
                id: id || nextCatalogId(),
                name,
                sportId: sportId || MOCK_SPORTS[0]?.id || '',
                requiredFactorIds: factorIds,
              });
              createdRows += 1;
            }
            break;
          }
          case 'factors': {
            const name = get(row, 'name');
            if (!name) continue;
            const categoryId = get(row, 'category_id');
            const sportIds = get(row, 'applicable_sport_ids')
              .split(';')
              .map((value) => value.trim())
              .filter(Boolean);
            const existing = MOCK_FACTORS.find((item) => item.id === id);
            if (existing) {
              existing.name = name;
              if (categoryId) existing.categoryId = categoryId;
              existing.applicableSportIds = sportIds;
              existing.appliesToAllSports = sportIds.length === 0;
              updatedRows += 1;
            } else {
              MOCK_FACTORS.push({
                id: id || nextCatalogId(),
                name,
                categoryId: categoryId || MOCK_FACTOR_CATEGORIES[0]?.id || '',
                applicableSportIds: sportIds,
                appliesToAllSports: sportIds.length === 0,
              });
              createdRows += 1;
            }
            break;
          }
        }
      }

      return HttpResponse.json({
        sheets: [
          {
            sheetName: catalogType,
            totalRows: dataRows.length,
            createdRows,
            updatedRows,
            failedRows: 0,
            errors: [],
          },
        ],
      });
    },
  ),
  http.get(`${API}/backoffice/sports-catalog/sports/translations/export`, ({ request }) => {
    const selectedLocales = getSelectedLocales(request);
    return csvResponse(
      'sports_translations.csv',
      ['ID', 'Base', ...selectedLocales],
      buildCatalogTranslationExportRows('sport', selectedLocales),
    );
  }),
  http.get(`${API}/backoffice/sports-catalog/disciplines/translations/export`, ({ request }) => {
    const selectedLocales = getSelectedLocales(request);
    return csvResponse(
      'disciplines_translations.csv',
      ['ID', 'Base', ...selectedLocales],
      buildCatalogTranslationExportRows('discipline', selectedLocales),
    );
  }),
  http.get(`${API}/backoffice/sports-catalog/exercises/translations/export`, ({ request }) => {
    const selectedLocales = getSelectedLocales(request);
    return csvResponse(
      'exercises_translations.csv',
      ['ID', 'Base', ...selectedLocales],
      buildCatalogTranslationExportRows('exercise', selectedLocales),
    );
  }),
  http.get(`${API}/backoffice/sports-catalog/metrics/translations/export`, ({ request }) => {
    const selectedLocales = getSelectedLocales(request);
    return csvResponse(
      'metrics_translations.csv',
      ['ID', 'Base', ...selectedLocales],
      buildCatalogTranslationExportRows('metric', selectedLocales),
    );
  }),
  http.get(`${API}/backoffice/sports-catalog/factors/translations/export`, ({ request }) => {
    const selectedLocales = getSelectedLocales(request);
    return csvResponse(
      'factors_translations.csv',
      ['ID', 'Base', ...selectedLocales],
      buildCatalogTranslationExportRows('factor', selectedLocales),
    );
  }),
  http.get(
    `${API}/backoffice/sports-catalog/training-factor-categories/translations/export`,
    ({ request }) => {
      const selectedLocales = getSelectedLocales(request);
      return csvResponse(
        'training_factor_categories_translations.csv',
        ['ID', 'Base', ...selectedLocales],
        buildCatalogTranslationExportRows('training-factor-category', selectedLocales),
      );
    },
  ),
  http.post(`${API}/backoffice/sports-catalog/sports/translations/import`, async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return HttpResponse.json(
        {
          errorCode: 'empty_file',
          errorMessage: 'The uploaded file is empty.',
        },
        { status: 400 },
      );
    }
    const rows = parseCsv(await file.text());
    const headers = rows[0] ?? [];
    const dataRows = rows.slice(1);
    if (headers.length === 0) {
      return HttpResponse.json(
        {
          errorCode: 'empty_csv',
          errorMessage: 'The CSV file does not contain any data rows.',
        },
        { status: 400 },
      );
    }
    const localeHeaders = headers.slice(2);
    let updatedRows = 0;
    for (const row of dataRows) {
      const sportId = row[0]?.trim();
      if (!sportId) continue;
      const entity = MOCK_SPORTS.find((item) => item.id === sportId);
      if (!entity) continue;
      if (row[1]) entity.name = row[1];
      for (const locale of localeHeaders) {
        const value = row[headers.indexOf(locale)]?.trim() ?? '';
        if (!value) continue;
        if (upsertCatalogTranslation('sport', sportId, locale, { name: value })) {
          updatedRows += 1;
        }
      }
    }
    return HttpResponse.json({
      sheets: [
        {
          sheetName: 'sports_translations',
          totalRows: dataRows.length,
          createdRows: 0,
          updatedRows,
          failedRows: 0,
          errors: [],
        },
      ],
    });
  }),
  http.post(
    `${API}/backoffice/sports-catalog/disciplines/translations/import`,
    async ({ request }) => {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!(file instanceof File) || file.size === 0) {
        return HttpResponse.json(
          {
            errorCode: 'empty_file',
            errorMessage: 'The uploaded file is empty.',
          },
          { status: 400 },
        );
      }
      const rows = parseCsv(await file.text());
      const headers = rows[0] ?? [];
      const dataRows = rows.slice(1);
      if (headers.length === 0) {
        return HttpResponse.json(
          {
            errorCode: 'empty_csv',
            errorMessage: 'The CSV file does not contain any data rows.',
          },
          { status: 400 },
        );
      }
      const localeHeaders = headers.slice(2);
      let updatedRows = 0;
      for (const row of dataRows) {
        const id = row[0]?.trim();
        if (!id) continue;
        const entity = MOCK_DISCIPLINES.find((item) => item.id === id);
        if (!entity) continue;
        if (row[1]) entity.name = row[1];
        for (const locale of localeHeaders) {
          const value = row[headers.indexOf(locale)]?.trim() ?? '';
          if (!value) continue;
          if (upsertCatalogTranslation('discipline', id, locale, { name: value })) {
            updatedRows += 1;
          }
        }
      }
      return HttpResponse.json({
        sheets: [
          {
            sheetName: 'disciplines_translations',
            totalRows: dataRows.length,
            createdRows: 0,
            updatedRows,
            failedRows: 0,
            errors: [],
          },
        ],
      });
    },
  ),
  http.post(
    `${API}/backoffice/sports-catalog/exercises/translations/import`,
    async ({ request }) => {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!(file instanceof File) || file.size === 0) {
        return HttpResponse.json(
          {
            errorCode: 'empty_file',
            errorMessage: 'The uploaded file is empty.',
          },
          { status: 400 },
        );
      }
      const rows = parseCsv(await file.text());
      const headers = rows[0] ?? [];
      const dataRows = rows.slice(1);
      if (headers.length === 0) {
        return HttpResponse.json(
          {
            errorCode: 'empty_csv',
            errorMessage: 'The CSV file does not contain any data rows.',
          },
          { status: 400 },
        );
      }
      const localeHeaders = headers.slice(2);
      let updatedRows = 0;
      for (const row of dataRows) {
        const id = row[0]?.trim();
        if (!id) continue;
        const entity = MOCK_EXERCISES.find((item) => item.id === id);
        if (!entity) continue;
        if (row[1]) entity.name = row[1];
        for (const locale of localeHeaders) {
          const value = row[headers.indexOf(locale)]?.trim() ?? '';
          if (!value) continue;
          if (upsertCatalogTranslation('exercise', id, locale, { name: value })) {
            updatedRows += 1;
          }
        }
      }
      return HttpResponse.json({
        sheets: [
          {
            sheetName: 'exercises_translations',
            totalRows: dataRows.length,
            createdRows: 0,
            updatedRows,
            failedRows: 0,
            errors: [],
          },
        ],
      });
    },
  ),
  http.post(`${API}/backoffice/sports-catalog/metrics/translations/import`, async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return HttpResponse.json(
        {
          errorCode: 'empty_file',
          errorMessage: 'The uploaded file is empty.',
        },
        { status: 400 },
      );
    }
    const rows = parseCsv(await file.text());
    const headers = rows[0] ?? [];
    const dataRows = rows.slice(1);
    if (headers.length === 0) {
      return HttpResponse.json(
        {
          errorCode: 'empty_csv',
          errorMessage: 'The CSV file does not contain any data rows.',
        },
        { status: 400 },
      );
    }
    const localeHeaders = headers.slice(2);
    let updatedRows = 0;
    for (const row of dataRows) {
      const id = row[0]?.trim();
      if (!id) continue;
      const entity = MOCK_INTENSITY_METRICS.find((item) => item.id === id);
      if (!entity) continue;
      if (row[1]) entity.name = row[1];
      for (const locale of localeHeaders) {
        const value = row[headers.indexOf(locale)]?.trim() ?? '';
        if (!value) continue;
        if (upsertCatalogTranslation('metric', id, locale, { name: value })) {
          updatedRows += 1;
        }
      }
    }
    return HttpResponse.json({
      sheets: [
        {
          sheetName: 'metrics_translations',
          totalRows: dataRows.length,
          createdRows: 0,
          updatedRows,
          failedRows: 0,
          errors: [],
        },
      ],
    });
  }),
  http.post(`${API}/backoffice/sports-catalog/factors/translations/import`, async ({ request }) => {
    const formData = await request.formData();
    const file = formData.get('file');
    if (!(file instanceof File) || file.size === 0) {
      return HttpResponse.json(
        {
          errorCode: 'empty_file',
          errorMessage: 'The uploaded file is empty.',
        },
        { status: 400 },
      );
    }
    const rows = parseCsv(await file.text());
    const headers = rows[0] ?? [];
    const dataRows = rows.slice(1);
    if (headers.length === 0) {
      return HttpResponse.json(
        {
          errorCode: 'empty_csv',
          errorMessage: 'The CSV file does not contain any data rows.',
        },
        { status: 400 },
      );
    }
    const localeHeaders = headers.slice(2);
    let updatedRows = 0;
    for (const row of dataRows) {
      const id = row[0]?.trim();
      if (!id) continue;
      const entity = MOCK_FACTORS.find((item) => item.id === id);
      if (!entity) continue;
      if (row[1]) entity.name = row[1];
      for (const locale of localeHeaders) {
        const value = row[headers.indexOf(locale)]?.trim() ?? '';
        if (!value) continue;
        if (upsertCatalogTranslation('factor', id, locale, { name: value })) {
          updatedRows += 1;
        }
      }
    }
    return HttpResponse.json({
      sheets: [
        {
          sheetName: 'factors_translations',
          totalRows: dataRows.length,
          createdRows: 0,
          updatedRows,
          failedRows: 0,
          errors: [],
        },
      ],
    });
  }),
  http.post(
    `${API}/backoffice/sports-catalog/training-factor-categories/translations/import`,
    async ({ request }) => {
      const formData = await request.formData();
      const file = formData.get('file');
      if (!(file instanceof File) || file.size === 0) {
        return HttpResponse.json(
          {
            errorCode: 'empty_file',
            errorMessage: 'The uploaded file is empty.',
          },
          { status: 400 },
        );
      }
      const rows = parseCsv(await file.text());
      const headers = rows[0] ?? [];
      const dataRows = rows.slice(1);
      if (headers.length === 0) {
        return HttpResponse.json(
          {
            errorCode: 'empty_csv',
            errorMessage: 'The CSV file does not contain any data rows.',
          },
          { status: 400 },
        );
      }
      const localeHeaders = headers.slice(2);
      let updatedRows = 0;
      for (const row of dataRows) {
        const id = row[0]?.trim();
        if (!id) continue;
        const entity = MOCK_FACTOR_CATEGORIES.find((item) => item.id === id);
        if (!entity) continue;
        if (row[1]) entity.name = row[1];
        for (const locale of localeHeaders) {
          const value = row[headers.indexOf(locale)]?.trim() ?? '';
          if (!value) continue;
          if (
            upsertCatalogTranslation('training-factor-category', id, locale, {
              name: value,
            })
          ) {
            updatedRows += 1;
          }
        }
      }
      return HttpResponse.json({
        sheets: [
          {
            sheetName: 'training_factor_categories_translations',
            totalRows: dataRows.length,
            createdRows: 0,
            updatedRows,
            failedRows: 0,
            errors: [],
          },
        ],
      });
    },
  ),
  http.get(`${API}/backoffice/sports-catalog/sports/:id/translations`, ({ params }) => {
    const view = getCatalogTranslationView('sport', String(params.id));
    return view
      ? HttpResponse.json(view)
      : HttpResponse.json({ error: 'not_found' }, { status: 404 });
  }),
  http.get(`${API}/backoffice/sports-catalog/disciplines/:id/translations`, ({ params }) => {
    const view = getCatalogTranslationView('discipline', String(params.id));
    return view
      ? HttpResponse.json(view)
      : HttpResponse.json({ error: 'not_found' }, { status: 404 });
  }),
  http.get(`${API}/backoffice/sports-catalog/exercises/:id/translations`, ({ params }) => {
    const view = getCatalogTranslationView('exercise', String(params.id));
    return view
      ? HttpResponse.json(view)
      : HttpResponse.json({ error: 'not_found' }, { status: 404 });
  }),
  http.get(`${API}/backoffice/sports-catalog/factors/:id/translations`, ({ params }) => {
    const view = getCatalogTranslationView('factor', String(params.id));
    return view
      ? HttpResponse.json(view)
      : HttpResponse.json({ error: 'not_found' }, { status: 404 });
  }),
  http.get(
    `${API}/backoffice/sports-catalog/training-factor-categories/:id/translations`,
    ({ params }) => {
      const view = getCatalogTranslationView('training-factor-category', String(params.id));
      return view
        ? HttpResponse.json(view)
        : HttpResponse.json({ error: 'not_found' }, { status: 404 });
    },
  ),

  // ─── Sports Catalog · CRUD (POST/PUT · BE-REAL) ───────────────
  // Mutan los fixtures in-memory para que la lista refleje el cambio con
  // MOCK_API=true. IDs deterministas (contador incremental, sin crypto) para
  // evitar mismatch SSR/hidratación. Devuelven la entidad creada/actualizada.
  http.post(`${API}/backoffice/sports-catalog/sports`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      name?: string;
      code?: string;
      type?: 'Deportiva' | 'Generica' | 'Profesional';
      colorHex?: unknown;
    } | null;
    if (!body?.name?.trim() || !body.code?.trim()) {
      return HttpResponse.json({ error: 'name_required' }, { status: 400 });
    }
    // En el alta no hay color previo que conservar: omitido y vaciado acaban
    // igual, en un deporte sin color (CreateSport.cs solo rechaza `Invalid`).
    const color = readMockSportColor(body.colorHex);
    if (color.state === 'invalid') {
      return HttpResponse.json({ error: 'sport_color_invalid' }, { status: 400 });
    }
    const name = body.name.trim();
    const sport = {
      id: nextCatalogId(),
      name,
      code: body.code.trim(),
      type: body.type || 'Deportiva',
      colorHex: color.state === 'valid' ? color.colorHex : null,
      isActive: true,
    };
    MOCK_SPORTS.push(sport);
    return HttpResponse.json(sport, { status: 201 });
  }),
  // Baja / reactivación de un deporte. No borra: solo conmuta `isActive`, para que
  // el histórico de actividades que referencia su Guid siga resolviendo el nombre.
  http.put(`${API}/backoffice/sports-catalog/sports/:id/active`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      isActive?: boolean;
    } | null;
    const idx = MOCK_SPORTS.findIndex((s) => s.id === params.id);
    const current = MOCK_SPORTS[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (typeof body?.isActive !== 'boolean') {
      return HttpResponse.json({ error: 'is_active_required' }, { status: 400 });
    }
    const updated = { ...current, isActive: body.isActive };
    MOCK_SPORTS[idx] = updated;
    return HttpResponse.json(updated);
  }),
  http.put(`${API}/backoffice/sports-catalog/sports/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      name?: string;
      code?: string;
      type?: 'Deportiva' | 'Generica' | 'Profesional';
      colorHex?: unknown;
    } | null;
    const idx = MOCK_SPORTS.findIndex((s) => s.id === params.id);
    const current = MOCK_SPORTS[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (!body?.name?.trim() || !body.code?.trim()) {
      return HttpResponse.json({ error: 'name_required' }, { status: 400 });
    }
    // Las tres lecturas, como UpdateSport.cs: omitido conserva el color que ya
    // tenía, cadena vacía lo quita y un hex válido lo sustituye.
    const color = readMockSportColor(body.colorHex);
    if (color.state === 'invalid') {
      return HttpResponse.json({ error: 'sport_color_invalid' }, { status: 400 });
    }
    const colorHex =
      color.state === 'omitted'
        ? current.colorHex
        : color.state === 'cleared'
          ? null
          : color.colorHex;
    const updated = {
      ...current,
      name: body.name.trim(),
      code: body.code.trim(),
      colorHex,
    };
    MOCK_SPORTS[idx] = updated;
    return HttpResponse.json(updated);
  }),
  http.put(
    `${API}/backoffice/sports-catalog/sports/:id/translations/:locale`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        locale?: string;
        name?: string;
        sourceLocale?: string;
      } | null;
      const view = upsertCatalogTranslation(
        'sport',
        String(params.id),
        String(params.locale),
        body ?? {},
      );
      return view
        ? HttpResponse.json(view)
        : HttpResponse.json({ error: 'not_found' }, { status: 404 });
    },
  ),

  http.post(`${API}/backoffice/sports-catalog/metrics`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      name?: string;
      measure?: string;
    } | null;
    if (!body?.name?.trim() || !body?.measure?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const metric = {
      id: nextCatalogId(),
      name: body.name.trim(),
      measure: body.measure.trim(),
    };
    MOCK_INTENSITY_METRICS.push(metric);
    return HttpResponse.json(metric, { status: 201 });
  }),
  http.put(`${API}/backoffice/sports-catalog/metrics/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      name?: string;
      measure?: string;
    } | null;
    const idx = MOCK_INTENSITY_METRICS.findIndex((metric) => metric.id === params.id);
    const current = MOCK_INTENSITY_METRICS[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (!body?.name?.trim() || !body?.measure?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const updated = {
      ...current,
      name: body.name.trim(),
      measure: body.measure.trim(),
    };
    MOCK_INTENSITY_METRICS[idx] = updated;
    return HttpResponse.json(updated);
  }),
  http.delete(`${API}/backoffice/sports-catalog/metrics/:id`, ({ params }) => {
    const metricId = String(params.id);
    const inUse = MOCK_DISCIPLINES.some((discipline) => discipline.metricIds.includes(metricId));
    if (inUse) {
      return HttpResponse.json(
        {
          errorCode: 'metric_in_use',
          errorMessage: 'Metric is used by a discipline.',
        },
        { status: 400 },
      );
    }
    const idx = MOCK_INTENSITY_METRICS.findIndex((metric) => metric.id === metricId);
    if (idx < 0) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    MOCK_INTENSITY_METRICS.splice(idx, 1);
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${API}/backoffice/sports-catalog/metrics/:id/translations`, ({ params }) => {
    const view = getCatalogTranslationView('metric', String(params.id));
    return view
      ? HttpResponse.json(view)
      : HttpResponse.json({ error: 'not_found' }, { status: 404 });
  }),
  http.put(
    `${API}/backoffice/sports-catalog/metrics/:id/translations/:locale`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        locale?: string;
        name?: string;
        sourceLocale?: string;
      } | null;
      const view = upsertCatalogTranslation(
        'metric',
        String(params.id),
        String(params.locale),
        body ?? {},
      );
      return view
        ? HttpResponse.json(view)
        : HttpResponse.json({ error: 'not_found' }, { status: 404 });
    },
  ),

  http.post(`${API}/backoffice/sports-catalog/disciplines`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      sportId?: string;
      name?: string;
      code?: string;
      exerciseIds?: string[];
      metricIds?: string[];
    } | null;
    if (!body?.sportId || !body?.name?.trim() || !body.code?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const discipline = {
      id: nextCatalogId(),
      sportId: body.sportId,
      name: body.name.trim(),
      code: body.code.trim(),
      exerciseIds: body.exerciseIds ?? [],
      metricIds: body.metricIds ?? [],
      isActive: true,
    };
    MOCK_DISCIPLINES.push(discipline);
    return HttpResponse.json(discipline, { status: 201 });
  }),
  // Baja / reactivación de una disciplina. Ver nota del handler equivalente de sports.
  http.put(
    `${API}/backoffice/sports-catalog/disciplines/:id/active`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        isActive?: boolean;
      } | null;
      const idx = MOCK_DISCIPLINES.findIndex((d) => d.id === params.id);
      const current = MOCK_DISCIPLINES[idx];
      if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
      if (typeof body?.isActive !== 'boolean') {
        return HttpResponse.json({ error: 'is_active_required' }, { status: 400 });
      }
      const updated = { ...current, isActive: body.isActive };
      MOCK_DISCIPLINES[idx] = updated;
      return HttpResponse.json(updated);
    },
  ),
  http.put(`${API}/backoffice/sports-catalog/disciplines/:id`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      sportId?: string;
      name?: string;
      code?: string;
      exerciseIds?: string[];
      metricIds?: string[];
    } | null;
    const idx = MOCK_DISCIPLINES.findIndex((d) => d.id === params.id);
    const current = MOCK_DISCIPLINES[idx];
    if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
    if (!body?.sportId || !body?.name?.trim() || !body.code?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const updated = {
      ...current,
      sportId: body.sportId,
      name: body.name.trim(),
      code: body.code.trim(),
      exerciseIds: body.exerciseIds ?? current.exerciseIds,
      metricIds: body.metricIds ?? current.metricIds,
    };
    MOCK_DISCIPLINES[idx] = updated;
    return HttpResponse.json(updated);
  }),
  http.put(
    `${API}/backoffice/sports-catalog/disciplines/:id/translations/:locale`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        locale?: string;
        name?: string;
        sourceLocale?: string;
      } | null;
      const view = upsertCatalogTranslation(
        'discipline',
        String(params.id),
        String(params.locale),
        body ?? {},
      );
      return view
        ? HttpResponse.json(view)
        : HttpResponse.json({ error: 'not_found' }, { status: 404 });
    },
  ),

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
      code: slugifyCatalogCode(body.name.trim()),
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
      code: slugifyCatalogCode(body.name.trim()),
      requiredFactorIds: body.requiredFactorIds ?? current.requiredFactorIds,
    };
    MOCK_EXERCISES[idx] = updated;
    return HttpResponse.json(updated);
  }),
  http.put(
    `${API}/backoffice/sports-catalog/exercises/:id/translations/:locale`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        locale?: string;
        name?: string;
        sourceLocale?: string;
      } | null;
      const view = upsertCatalogTranslation(
        'exercise',
        String(params.id),
        String(params.locale),
        body ?? {},
      );
      return view
        ? HttpResponse.json(view)
        : HttpResponse.json({ error: 'not_found' }, { status: 404 });
    },
  ),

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
  http.put(
    `${API}/backoffice/sports-catalog/factors/:id/translations/:locale`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        locale?: string;
        name?: string;
        sourceLocale?: string;
      } | null;
      const view = upsertCatalogTranslation(
        'factor',
        String(params.id),
        String(params.locale),
        body ?? {},
      );
      return view
        ? HttpResponse.json(view)
        : HttpResponse.json({ error: 'not_found' }, { status: 404 });
    },
  ),

  http.post(`${API}/backoffice/sports-catalog/training-factor-categories`, async ({ request }) => {
    const body = (await request.json().catch(() => null)) as {
      name?: string;
    } | null;
    if (!body?.name?.trim()) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }
    const category = { id: nextCatalogId(), name: body.name.trim() };
    MOCK_FACTOR_CATEGORIES.push(category);
    return HttpResponse.json(category, { status: 201 });
  }),
  http.put(
    `${API}/backoffice/sports-catalog/training-factor-categories/:id`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        name?: string;
      } | null;
      const idx = MOCK_FACTOR_CATEGORIES.findIndex((c) => c.id === params.id);
      const current = MOCK_FACTOR_CATEGORIES[idx];
      if (!current) return HttpResponse.json({ error: 'not_found' }, { status: 404 });
      if (!body?.name?.trim()) {
        return HttpResponse.json({ error: 'invalid' }, { status: 400 });
      }
      const updated = { ...current, name: body.name.trim() };
      MOCK_FACTOR_CATEGORIES[idx] = updated;
      return HttpResponse.json(updated);
    },
  ),
  http.put(
    `${API}/backoffice/sports-catalog/training-factor-categories/:id/translations/:locale`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        locale?: string;
        name?: string;
        sourceLocale?: string;
      } | null;
      const view = upsertCatalogTranslation(
        'training-factor-category',
        String(params.id),
        String(params.locale),
        body ?? {},
      );
      return view
        ? HttpResponse.json(view)
        : HttpResponse.json({ error: 'not_found' }, { status: 404 });
    },
  ),

  // ─── Identity access catalog · roles & permissions text management ─────────
  http.get(`${API}/backoffice/catalog/roles`, () => HttpResponse.json(getRoleCatalogFixtures())),
  http.put(`${API}/backoffice/catalog/roles/:id/description`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      displayName?: string;
    } | null;
    if (!body?.displayName?.trim()) {
      return HttpResponse.json({ error: 'display_name_required' }, { status: 400 });
    }
    const updated = updateRoleDescriptionFixture(Number(params.id), body.displayName);
    return updated
      ? HttpResponse.json(updated)
      : HttpResponse.json({ error: 'role_not_found' }, { status: 404 });
  }),
  http.post(
    `${API}/backoffice/catalog/roles/:id/translations/:locale`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        displayName?: string;
      } | null;
      if (!body?.displayName?.trim()) {
        return HttpResponse.json({ error: 'display_name_required' }, { status: 400 });
      }
      const updated = upsertRoleTranslationFixture(
        Number(params.id),
        String(params.locale),
        body.displayName,
      );
      return updated
        ? HttpResponse.json(updated)
        : HttpResponse.json({ error: 'role_not_found' }, { status: 404 });
    },
  ),
  http.get(`${API}/backoffice/catalog/permissions`, () =>
    HttpResponse.json(getPermissionCatalogFixtures()),
  ),
  http.put(`${API}/backoffice/catalog/permissions/:id/description`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      description?: string;
    } | null;
    if (!body?.description?.trim()) {
      return HttpResponse.json({ error: 'description_required' }, { status: 400 });
    }
    const updated = updatePermissionDescriptionFixture(Number(params.id), body.description);
    return updated
      ? HttpResponse.json(updated)
      : HttpResponse.json({ error: 'permission_not_found' }, { status: 404 });
  }),
  http.post(
    `${API}/backoffice/catalog/permissions/:id/translations/:locale`,
    async ({ params, request }) => {
      const body = (await request.json().catch(() => null)) as {
        description?: string;
      } | null;
      if (!body?.description?.trim()) {
        return HttpResponse.json({ error: 'description_required' }, { status: 400 });
      }
      const updated = upsertPermissionTranslationFixture(
        Number(params.id),
        String(params.locale),
        body.description,
      );
      return updated
        ? HttpResponse.json(updated)
        : HttpResponse.json({ error: 'permission_not_found' }, { status: 404 });
    },
  ),
  http.get(`${API}/backoffice/roles/:roleCode/permissions`, ({ params }) => {
    const assignments = getRolePermissionAssignmentsFixture(String(params.roleCode));
    return assignments
      ? HttpResponse.json(assignments)
      : HttpResponse.json({ error: 'role_not_found' }, { status: 404 });
  }),
  http.post(`${API}/backoffice/roles/:roleCode/permissions`, async ({ params, request }) => {
    const body = (await request.json().catch(() => null)) as {
      permissionCodes?: string[];
    } | null;
    if (!body?.permissionCodes?.length) {
      return HttpResponse.json({ error: 'invalid' }, { status: 400 });
    }

    const result = assignRolePermissionsFixture(String(params.roleCode), body.permissionCodes);
    return result
      ? HttpResponse.json(result)
      : HttpResponse.json({ error: 'role_not_found' }, { status: 404 });
  }),
  http.delete(`${API}/backoffice/roles/:roleCode/permissions/:permissionCode`, ({ params }) => {
    const updated = revokeRolePermissionFixture(
      String(params.roleCode),
      String(params.permissionCode),
    );
    return updated
      ? HttpResponse.json(updated)
      : HttpResponse.json({ error: 'permission_not_found' }, { status: 404 });
  }),
  http.get(`${API}/backoffice/catalog-sync`, () =>
    HttpResponse.json(getCatalogSyncStatusFixture()),
  ),
  http.post(`${API}/backoffice/catalog-sync`, () =>
    HttpResponse.json(syncCatalogFixtures(new Date().toISOString())),
  ),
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
        href: `${ADMIN_ROUTES.audit()}/breaches`,
      },
      {
        id: 'alert-002',
        severity: 'HIGH' as const,
        title: '3 DSR (Art.15) próximos a vencer SLA 30d',
        countdownSeconds: 48 * 3600,
        href: `${ADMIN_ROUTES.audit()}/dsr`,
      },
      {
        id: 'alert-003',
        severity: 'HIGH' as const,
        title: 'Payouts >30d pendientes liquidación',
        countdownSeconds: null,
        href: ADMIN_ROUTES.suscripciones(),
      },
      {
        id: 'alert-004',
        severity: 'MEDIUM' as const,
        title: 'KYC backlog: 12 profesionales >72h',
        countdownSeconds: null,
        href: ADMIN_ROUTES.verification.kyc(),
      },
      {
        id: 'alert-005',
        severity: 'MEDIUM' as const,
        title: 'DPAs próximos a vencer (<60d): Veriff, Stripe',
        countdownSeconds: null,
        href: `${ADMIN_ROUTES.audit()}/dpa-providers`,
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
