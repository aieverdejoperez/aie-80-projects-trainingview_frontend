// API contract: Admin users management (R025.C02 EJ-06)
// Detalle: R025_BACKOFFICE_SPEC.md §4.2 + PRD §22.3.2.
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/web/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE (actualizado 2026-06-22) ────────────────────────────────────
//   LISTA (`GET backoffice/users`) · YA es REAL en BackofficeApi
//     (IdentityAccessCatalogEndpoints.cs → acción `ListUsers`). Pero su shape es
//     LEAN respecto a este contrato de diseño (R025.C02): devuelve un ARRAY de
//     `UserCatalogView` { userId, email, username, accountStatus, emailVerified,
//     createdAt, updatedAt, assignments[] } paginado por `skip`/`take` y filtrable
//     por `status` (AccountStatus) y `roleCode`. NO trae plan, país, KYC, 2FA,
//     último login ni avatar, ni paginación con totalCount, ni los filtros
//     q/plan/country/kyc/twoFA/sort. Por eso `fetchAdminUserList` parsea la shape
//     REAL (BackofficeUserCatalog*) y la MAPEA al view-model rico de la tabla,
//     degradando los campos que el backend aún no provee (ver tickets de enriquecido).
//   DETALLE · el drawer ya consume endpoints dedicados por pestaña (`/profile`, `/subscriptions`, `/audits`, `/notes`).
//   BULK dedicate endpoints ya reales para suspend/reactivate/force-logout; el resto
//     de mutations individuales y detalle siguen mockeados por MSW hasta que backend
//     las implemente.
//   GAP-PREFIX: ya `backoffice/*` (canónico §8). No usa `/admin/*`.
//   CASING: respuestas de mutation con snake_case (job_id, estimated_minutes,
//     user_ids) son transport estable consumido por app/admin/users/page.tsx; se
//     mantienen. Resto del shape (list/detail) camelCase.

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ─── Filtros + ordenación ────────────────────────────────────────

export const AdminUserRoleFilterSchema = z.enum([
  'athlete',
  'coach',
  'health_professional',
  'org_admin',
  'business_owner',
  'distributor',
  'advertiser',
  'platform_admin',
  'super_admin',
]);
export type AdminUserRoleFilter = z.infer<typeof AdminUserRoleFilterSchema>;

export const AdminUserStatusFilterSchema = z.enum([
  'active',
  'suspended',
  'banned',
  'pending_verification',
]);

export const AdminUserKycFilterSchema = z.enum(['verified', 'pending', 'rejected', 'na']);

export const AdminUserSortSchema = z.enum([
  'created_desc',
  'created_asc',
  'last_login_desc',
  'email_asc',
]);
export type AdminUserSort = z.infer<typeof AdminUserSortSchema>;

export const AdminUserListRequestSchema = z
  .object({
    cursor: z.string().nullish(),
    limit: z.number().int().min(1).max(100).default(50),
    q: z.string().max(254).nullish(),
    role: AdminUserRoleFilterSchema.optional(),
    status: AdminUserStatusFilterSchema.optional(),
    plan: z.string().optional(),
    country: z.string().length(2).optional(),
    kyc: AdminUserKycFilterSchema.optional(),
    twoFA: z.boolean().optional(),
    sort: AdminUserSortSchema.default('created_desc'),
  })
  .strict();
export type AdminUserListRequest = z.infer<typeof AdminUserListRequestSchema>;

// ─── Item de listado ─────────────────────────────────────────────

export const AdminUserListItemSchema = z
  .object({
    id: z.string().uuid(),
    email: z.string().email(),
    name: z.string(),
    avatarUrl: z.string().url().nullable(),
    roles: z.array(z.string()),
    plan: z.string(),
    country: z.string().length(2),
    isActive: z.boolean(),
    hasActiveSession: z.boolean(),
    is2faEnabled: z.boolean(),
    kycStatus: AdminUserKycFilterSchema,
    lastLoginAt: z.string().datetime().nullable(),
    createdAt: z.string().datetime(),
  })
  .strict();
export type AdminUserListItem = z.infer<typeof AdminUserListItemSchema>;

export const AdminUserListResponseSchema = z
  .object({
    items: z.array(AdminUserListItemSchema),
    nextCursor: z.string().nullable(),
    totalCount: z.number().int().nonnegative(),
  })
  .strict();
export type AdminUserListResponse = z.infer<typeof AdminUserListResponseSchema>;

// ─── Shape REAL del backend (UserCatalogView[]) ──────────────────
// Espejo 1:1 de IdentityAccess/Application/Users/ListUsers/UserCatalogView.cs.
// Lo que devuelve hoy `GET backoffice/users`. Se valida en el borde y se mapea al
// view-model rico de la tabla.

export const BackofficeUserAssignmentSchema = z
  .object({
    id: z.string(),
    roleCode: z.string(),
    isVerified: z.boolean(),
    isActive: z.boolean(),
  })
  .strict();

export const BackofficeUserCatalogItemSchema = z
  .object({
    userId: z.string().uuid(),
    email: z.string().email(),
    username: z.string(),
    /** Nombre del enum AccountStatus del backend: Active | PendingEmailVerification | PendingDeletion. */
    accountStatus: z.string(),
    emailVerified: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
    /** Indicador de sesión activa que el backend real ya expone. */
    hasActiveSession: z.boolean().optional(),
    /** Última sesión del usuario (FE-first; backend pendiente de resolverla desde
     *  sessions/auth o audit `login`). `.nullish()` → el real, que aún no la envía,
     *  parsea OK; el mock la rellena. */
    lastLoginAt: z.string().nullish(),
    assignments: z.array(BackofficeUserAssignmentSchema),
  })
  .strict();
export type BackofficeUserCatalogItem = z.infer<typeof BackofficeUserCatalogItemSchema>;

/** La respuesta real es un array directo (sin metadatos de paginación). */
export const BackofficeUserCatalogResponseSchema = z.array(BackofficeUserCatalogItemSchema);

// Mapeo estado FE → AccountStatus del backend (IdentityAccessModel.cs).
// `Todos` se omite; el resto se traduce al valor que espera la query del backend.
const FE_TO_BACKEND_STATUS: Partial<Record<string, string>> = {
  active: 'Active',
  suspended: 'Suspended',
  pending_verification: 'PendingEmailVerification',
};
/** Roles a mostrar: quita el rol técnico 'default' y conserva el resto tal cual. */
function defaultRoles(roleCodes: string[]): string[] {
  return roleCodes.filter((r) => r && r !== 'default');
}

/** Proyecta la shape lean del backend al view-model rico de la tabla, degradando
 *  los campos que el backend aún no provee (plan/país/KYC/2FA/lastLogin/avatar). */
function mapCatalogToListItem(u: BackofficeUserCatalogItem): AdminUserListItem {
  return {
    id: u.userId,
    email: u.email,
    name: u.username,
    avatarUrl: null,
    // Roles reales del usuario, descartando el rol técnico 'default'. Si no queda
    // ninguno (cuenta sin asignaciones) → 'athlete' es el rol implícito del producto.
    roles: defaultRoles(u.assignments.map((a) => a.roleCode)),
    plan: '', // backend no lo provee aún
    country: '', // backend no lo provee aún
    // El backend serializa AccountStatus en minúsculas (Status.ToString().ToLowerInvariant()):
    // 'active' | 'pendingemailverification' | 'pendingdeletion'. Solo 'active' = activo.
    isActive: u.accountStatus.toLowerCase() === 'active',
    // No inferimos sesión activa desde `lastLoginAt`: si el backend real aún no la
    // expone, degradamos a false hasta que TV-772 añada el dato al listado.
    hasActiveSession: u.hasActiveSession ?? false,
    is2faEnabled: false, // backend no lo provee aún
    kycStatus: 'na', // backend no lo provee aún
    lastLoginAt: u.lastLoginAt ?? null, // FE-first; null hasta que backend la envíe
    createdAt: u.createdAt,
  };
}

async function ensureMutationSucceeded(response: Response, fallbackMessage: string): Promise<void> {
  if (response.ok) {
    return;
  }

  let message = fallbackMessage;

  try {
    const payload = (await response.json()) as
      | {
          errorMessage?: string;
          detail?: string;
          title?: string;
        }
      | undefined;

    message = payload?.errorMessage ?? payload?.detail ?? payload?.title ?? fallbackMessage;
  } catch {
    // Ignore invalid or empty error payloads and keep the fallback message.
  }

  throw new Error(message);
}

export async function fetchAdminUserList(
  params: AdminUserListRequest,
): Promise<AdminUserListResponse> {
  const parsed = AdminUserListRequestSchema.parse(params);

  // El backend pagina por skip/take (no cursor). Codificamos el cursor como el
  // `skip` siguiente (string numérico) para mantener el contrato del componente.
  const skip = parsed.cursor ? Math.max(0, Number.parseInt(parsed.cursor, 10) || 0) : 0;
  const take = parsed.limit;

  const search = new URLSearchParams();
  search.set('skip', String(skip));
  search.set('take', String(take));
  const backendStatus = parsed.status ? FE_TO_BACKEND_STATUS[parsed.status] : undefined;
  if (backendStatus) search.set('status', backendStatus);
  if (parsed.role) search.set('roleCode', parsed.role);
  // NOTA: q/plan/country/kyc/twoFA/sort no los soporta el endpoint real todavía;
  // se ignoran server-side (degradación documentada; ver ticket de enriquecido BE).

  const response = await apiClient
    .get(`backoffice/users?${search.toString()}`, { throwHttpErrors: false })
    .json();
  const rows = BackofficeUserCatalogResponseSchema.parse(response);

  return {
    items: rows.map(mapCatalogToListItem),
    // Hay más página si la actual vino llena; el backend no devuelve total.
    nextCursor: rows.length === take ? String(skip + take) : null,
    // El backend no devuelve total → aproximamos al límite inferior conocido.
    totalCount: skip + rows.length,
  };
}

// ─── Mutations ───────────────────────────────────────────────────

export const AdminUserSuspendRequestSchema = z
  .object({
    reason: z.string().min(10).max(500),
  })
  .strict();

export async function adminUserSuspend(id: string, reason: string): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/suspend`, {
    json: { reason },
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(response, 'No se pudo suspender el usuario.');
}

export async function adminUserBulkSuspend(userIds: string[], reason?: string): Promise<void> {
  const parsed = z
    .object({
      user_ids: z.array(z.string().uuid()).min(1).max(500),
      reason: z.string().min(10).max(500).optional(),
    })
    .parse({
      user_ids: userIds,
      reason: reason?.trim() ? reason.trim() : undefined,
    });
  const response = await apiClient.post('backoffice/users/bulk/suspend', {
    json: parsed,
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(response, 'No se pudieron suspender los usuarios seleccionados.');
}

export async function adminUserReactivate(id: string): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/reactivate`, {
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(response, 'No se pudo reactivar el usuario.');
}

export async function adminUserBulkReactivate(userIds: string[]): Promise<void> {
  const parsed = z.object({ user_ids: z.array(z.string().uuid()).min(1).max(500) }).parse({
    user_ids: userIds,
  });
  const response = await apiClient.post('backoffice/users/bulk/reactivate', {
    json: parsed,
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(response, 'No se pudieron reactivar los usuarios seleccionados.');
}

export async function adminUserForce2FAReset(id: string): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/2fa/reset`, {
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(response, 'No se pudo resetear el 2FA del usuario.');
}

export async function adminUserForceLogout(id: string): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/force-logout`, {
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(response, 'No se pudo forzar el logout del usuario.');
}

export async function adminUserBulkForceLogout(userIds: string[]): Promise<void> {
  const parsed = z.object({ user_ids: z.array(z.string().uuid()).min(1).max(500) }).parse({
    user_ids: userIds,
  });
  const response = await apiClient.post('backoffice/users/bulk/force-logout', {
    json: parsed,
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(
    response,
    'No se pudo forzar el cierre de sesión de los usuarios seleccionados.',
  );
}

export const AdminUserBroadcastEmailRequestSchema = z
  .object({
    subject: z.string().min(1).max(140),
    body: z.string().min(1),
    scope: z.enum(['all', 'selected']),
    user_ids: z.array(z.string().uuid()).optional(),
  })
  .strict();

export const AdminUserBroadcastEmailResponseSchema = z
  .object({
    ok: z.boolean(),
    scope: z.enum(['all', 'selected', 'invalid']),
    requestedCount: z.number().int().nonnegative(),
    deliveredCount: z.number().int().nonnegative(),
    skippedCount: z.number().int().nonnegative(),
  })
  .strict();

export type AdminUserBroadcastEmailResponse = z.infer<typeof AdminUserBroadcastEmailResponseSchema>;

export async function adminUserBroadcastEmail(
  body: z.infer<typeof AdminUserBroadcastEmailRequestSchema>,
): Promise<AdminUserBroadcastEmailResponse> {
  const response = await apiClient.post('backoffice/users/bulk/broadcast-email', {
    json: AdminUserBroadcastEmailRequestSchema.parse(body),
    throwHttpErrors: false,
  });
  const payload = (await response.json().catch(() => undefined)) as
    | { errorMessage?: string }
    | undefined;

  if (!response.ok) {
    throw new Error(
      typeof payload?.errorMessage === 'string' && payload.errorMessage.trim()
        ? payload.errorMessage
        : 'No se pudo enviar el broadcast de email.',
    );
  }

  return AdminUserBroadcastEmailResponseSchema.parse(payload);
}

export const AdminUserExportRgpdResponseSchema = z
  .object({
    ok: z.literal(true),
    job_id: z.string().uuid(),
    estimated_minutes: z.number().int().positive(),
  })
  .strict();

export async function adminUserExportRgpd(
  id: string,
): Promise<z.infer<typeof AdminUserExportRgpdResponseSchema>> {
  const response = await apiClient
    .post(`backoffice/users/${id}/export-rgpd`, { throwHttpErrors: false })
    .json();
  return AdminUserExportRgpdResponseSchema.parse(response);
}

export async function adminUserAnonymize(id: string, reason: string): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/anonymize`, {
    json: { reason },
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(response, 'No se pudo anonimizar el usuario.');
}

// ─── Bulk ────────────────────────────────────────────────────────

export const AdminUserBulkActionSchema = z.enum([
  'suspend',
  'reactivate',
  'broadcast_email',
  'export_segment',
  'tag',
]);
export type AdminUserBulkAction = z.infer<typeof AdminUserBulkActionSchema>;

export const AdminUserBulkRequestSchema = z
  .object({
    user_ids: z.array(z.string().uuid()).min(1).max(500),
    action: AdminUserBulkActionSchema,
    /** Payload libre dependiente de la action (ej. tag string, segment query). */
    payload: z.record(z.unknown()).optional(),
  })
  .strict();

export async function adminUserBulk(
  body: z.infer<typeof AdminUserBulkRequestSchema>,
): Promise<void> {
  const parsed = AdminUserBulkRequestSchema.parse(body);
  await apiClient.post('backoffice/users/bulk', {
    json: parsed,
    throwHttpErrors: false,
  });
}
