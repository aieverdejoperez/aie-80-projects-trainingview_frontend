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

import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { UserRoleAssignmentSchema } from './user-detail.contract';

// ─── Filtros + ordenación ────────────────────────────────────────

export const AdminUserRoleFilterSchema = z.string().min(1);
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
    email: z.string(),
    name: z.string(),
    avatarUrl: z.string().nullable(),
    roles: z.array(z.string()),
    plan: z.string(),
    country: z.string(),
    isActive: z.boolean(),
    hasActiveSession: z.boolean(),
    is2faEnabled: z.boolean(),
    kycStatus: AdminUserKycFilterSchema,
    lastLoginAt: z.string().nullable(),
    createdAt: z.string(),
  })
  .passthrough();
export type AdminUserListItem = z.infer<typeof AdminUserListItemSchema>;

export const AdminUserListResponseSchema = z
  .object({
    items: z.array(AdminUserListItemSchema),
    nextCursor: z.string().nullable(),
    totalCount: z.number().int().nonnegative(),
  })
  .passthrough();
export type AdminUserListResponse = z.infer<typeof AdminUserListResponseSchema>;

// ─── Shape REAL del backend (UserCatalogView[]) ──────────────────
// Espejo 1:1 de IdentityAccess/Application/Users/ListUsers/UserCatalogView.cs.
// Lo que devuelve hoy `GET backoffice/users`. Se valida en el borde y se mapea al
// view-model rico de la tabla.

export const BackofficeUserAssignmentSchema = z
  .object({
    roleCode: z.string(),
    isVerified: z.boolean(),
    isActive: z.boolean(),
  })
  .passthrough();
export type BackofficeUserAssignment = z.infer<typeof BackofficeUserAssignmentSchema>;

export const BackofficeUserCatalogItemSchema = z
  .object({
    userId: z.string().uuid(),
    email: z.string(),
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
    externalId: z.string().nullish(),
    kycStatus: z.string().nullish(),
    assignments: z.array(BackofficeUserAssignmentSchema),
  })
  .passthrough();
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

/** Roles a mostrar en listado: solo roles activos y sin el rol técnico 'default'. */
function activeRoles(assignments: BackofficeUserAssignment[]): string[] {
  return assignments
    .filter((assignment) => assignment.isActive)
    .map((assignment) => assignment.roleCode)
    .filter((roleCode) => roleCode && roleCode !== 'default');
}

function mapKycStatus(status?: string | null): AdminUserListItem['kycStatus'] {
  if (!status) return 'na';
  const normalized = status.toLowerCase();
  if (normalized === 'verified') return 'verified';
  if (normalized === 'pending') return 'pending';
  if (normalized === 'rejected') return 'rejected';
  return 'na';
}

/** Proyecta la shape lean del backend al view-model rico de la tabla, degradando
 *  los campos que el backend aún no provee (plan/país/KYC/2FA/lastLogin/avatar). */
function mapCatalogToListItem(u: BackofficeUserCatalogItem): AdminUserListItem {
  return {
    id: u.userId,
    email: u.email,
    name: u.username,
    avatarUrl: null,
    // Roles activos visibles en el listado. El histórico completo vive en el drawer
    // de perfil, donde sí se muestran activos y revocados con fechas.
    roles: activeRoles(u.assignments),
    plan: '', // backend no lo provee aún
    country: '', // backend no lo provee aún
    // El backend serializa AccountStatus en minúsculas (Status.ToString().ToLowerInvariant()):
    // 'active' | 'pendingemailverification' | 'pendingdeletion'. Solo 'active' = activo.
    isActive: u.accountStatus.toLowerCase() === 'active',
    // No inferimos sesión activa desde `lastLoginAt`: si el backend real aún no la
    // expone, degradamos a false hasta que TV-772 añada el dato al listado.
    hasActiveSession: u.hasActiveSession ?? false,
    is2faEnabled: false, // backend no lo provee aún
    kycStatus: mapKycStatus(u.kycStatus),
    lastLoginAt: u.lastLoginAt ?? null, // FE-first; null hasta que backend la envíe
    createdAt: u.createdAt,
  };
}

async function ensureMutationSucceeded(
  response: Response,
  fallbackMessage: string,
  forbiddenMessage?: string,
): Promise<void> {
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

    message =
      response.status === 403 && forbiddenMessage
        ? forbiddenMessage
        : (payload?.errorMessage ?? payload?.detail ?? payload?.title ?? fallbackMessage);
  } catch {
    if (response.status === 403 && forbiddenMessage) {
      message = forbiddenMessage;
    }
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

  const response = await apiClient.get(`backoffice/users?${search.toString()}`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el listado de usuarios.',
    'No tienes permisos para ver el listado de usuarios.',
  );
  const rows = BackofficeUserCatalogResponseSchema.parse(payload);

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
  await ensureMutationSucceeded(
    response,
    'No se pudo suspender el usuario.',
    'No tienes permisos para suspender este usuario.',
  );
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
  await ensureMutationSucceeded(
    response,
    'No se pudieron suspender los usuarios seleccionados.',
    'No tienes permisos para suspender usuarios.',
  );
}

export async function adminUserReactivate(id: string): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/reactivate`, {
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(
    response,
    'No se pudo reactivar el usuario.',
    'No tienes permisos para reactivar este usuario.',
  );
}

export async function adminUserBulkReactivate(userIds: string[]): Promise<void> {
  const parsed = z.object({ user_ids: z.array(z.string().uuid()).min(1).max(500) }).parse({
    user_ids: userIds,
  });
  const response = await apiClient.post('backoffice/users/bulk/reactivate', {
    json: parsed,
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(
    response,
    'No se pudieron reactivar los usuarios seleccionados.',
    'No tienes permisos para reactivar usuarios.',
  );
}

export async function adminUserForce2FAReset(id: string): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/2fa/reset`, {
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(
    response,
    'No se pudo resetear el 2FA del usuario.',
    'No tienes permisos para resetear el 2FA de este usuario.',
  );
}

export const AdminUserPasswordResetRequestSchema = z
  .object({
    newPassword: z.string().min(8),
    reason: z.string().min(10).max(500),
  })
  .strict();

export async function adminUserForcePasswordReset(
  id: string,
  payload: { newPassword: string; reason: string },
): Promise<void> {
  const parsed = AdminUserPasswordResetRequestSchema.parse(payload);
  const response = await apiClient.post(`backoffice/users/${id}/password/reset`, {
    json: parsed,
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(
    response,
    'No se pudo cambiar la contraseña del usuario.',
    'No tienes permisos para cambiar la contraseña de este usuario.',
  );
}

export async function adminUserForceLogout(id: string): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/force-logout`, {
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(
    response,
    'No se pudo forzar el logout del usuario.',
    'No tienes permisos para forzar el cierre de sesión de este usuario.',
  );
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
    'No tienes permisos para forzar el cierre de sesión de usuarios.',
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
      response.status === 403
        ? 'No tienes permisos para enviar este broadcast de email.'
        : typeof payload?.errorMessage === 'string' && payload.errorMessage.trim()
          ? payload.errorMessage
          : 'No se pudo enviar el broadcast de email.',
    );
  }

  return AdminUserBroadcastEmailResponseSchema.parse(payload);
}

export const AdminUserBroadcastPushRequestSchema = z
  .object({
    title: z.string().min(1).max(140),
    body: z.string().min(1),
    url: z.string().optional(),
    scope: z.enum(['all', 'selected']),
    method: z.enum(['pwa', 'inbox', 'toast']),
    user_ids: z.array(z.string().uuid()).optional(),
    image: z.string().optional(),
    vibrate: z.array(z.number()).optional(),
    tag: z.string().optional(),
    renotify: z.boolean().optional(),
    silent: z.boolean().optional(),
    requireInteraction: z.boolean().optional(),
    badgeCount: z.number().optional(),
    actions: z
      .array(
        z.object({
          action: z.string(),
          title: z.string(),
          icon: z.string().optional(),
        }),
      )
      .optional(),
    actionUrls: z.record(z.string()).optional(),
  })
  .strict();

export const AdminUserBroadcastPushResponseSchema = z
  .object({
    ok: z.boolean(),
    scope: z.enum(['all', 'selected', 'invalid']),
    requestedCount: z.number().int().nonnegative(),
    deliveredCount: z.number().int().nonnegative(),
    skippedCount: z.number().int().nonnegative(),
  })
  .strict();

export type AdminUserBroadcastPushResponse = z.infer<typeof AdminUserBroadcastPushResponseSchema>;

export async function adminUserBroadcastPush(
  body: z.infer<typeof AdminUserBroadcastPushRequestSchema>,
): Promise<AdminUserBroadcastPushResponse> {
  const response = await apiClient.post('backoffice/users/bulk/broadcast-push', {
    json: AdminUserBroadcastPushRequestSchema.parse(body),
    throwHttpErrors: false,
  });
  const payload = (await response.json().catch(() => undefined)) as
    | { errorMessage?: string }
    | undefined;

  if (!response.ok) {
    throw new Error(
      response.status === 403
        ? 'No tienes permisos para enviar este broadcast de notificaciones push.'
        : typeof payload?.errorMessage === 'string' && payload.errorMessage.trim()
          ? payload.errorMessage
          : 'No se pudo enviar el broadcast de notificaciones push.',
    );
  }

  return AdminUserBroadcastPushResponseSchema.parse(payload);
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
  const response = await apiClient.post(`backoffice/users/${id}/export-rgpd`, {
    throwHttpErrors: false,
  });
  const payload = await ensureMutationSucceeded(
    response,
    'No se pudo exportar el RGPD del usuario.',
    'No tienes permisos para exportar los datos RGPD de este usuario.',
  ).then(() => response.json());
  return AdminUserExportRgpdResponseSchema.parse(payload);
}

export const AdminUserBulkAnonymizeRequestSchema = z
  .object({
    user_ids: z.array(z.string().uuid()).min(1).max(500),
    reason: z.string().trim().min(10).max(500),
  })
  .strict();

export async function adminUserBulkAnonymize(userIds: string[], reason: string): Promise<void> {
  const parsed = AdminUserBulkAnonymizeRequestSchema.parse({
    user_ids: userIds,
    reason,
  });
  const response = await apiClient.post('backoffice/users/bulk/anonymize', {
    json: parsed,
    throwHttpErrors: false,
  });
  await ensureMutationSucceeded(
    response,
    'No se pudieron anonimizar los usuarios seleccionados.',
    'No tienes permisos para anonimizar usuarios.',
  );
}
export const AdminUserRoleAssignmentRequestSchema = z
  .object({
    roleCode: z.string().min(1),
  })
  .strict();

export async function adminUserAssignRole(
  id: string,
  roleCode: string,
): Promise<z.infer<typeof UserRoleAssignmentSchema>> {
  const response = await apiClient.post(`backoffice/users/${id}/roles`, {
    json: AdminUserRoleAssignmentRequestSchema.parse({ roleCode }),
    throwHttpErrors: false,
  });
  const payload = await ensureMutationSucceeded(
    response,
    'No se pudo asignar el rol.',
    'No tienes permisos para asignar roles a este usuario.',
  ).then(() => response.json());
  return UserRoleAssignmentSchema.parse(payload);
}

export async function adminUserRevokeRole(
  id: string,
  roleCode: string,
): Promise<z.infer<typeof UserRoleAssignmentSchema>> {
  const response = await apiClient.delete(
    `backoffice/users/${id}/roles/${encodeURIComponent(roleCode)}`,
    {
      throwHttpErrors: false,
    },
  );
  const payload = await ensureMutationSucceeded(
    response,
    'No se pudo revocar el rol.',
    'No tienes permisos para revocar roles de este usuario.',
  ).then(() => response.json());
  return UserRoleAssignmentSchema.parse(payload);
}
export const AdminPushBroadcastHistoryItemSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string(),
    body: z.string(),
    channel: z.string(),
    scope: z.string(),
    estimatedRecipients: z.number().int().nonnegative(),
    deliveredCount: z.number().int().nonnegative(),
    readCount: z.number().int().nonnegative(),
    clickCount: z.number().int().nonnegative(),
    createdAt: z.string(),
  })
  .passthrough();
export type AdminPushBroadcastHistoryItem = z.infer<typeof AdminPushBroadcastHistoryItemSchema>;

export const AdminPushBroadcastHistoryResponseSchema = z
  .object({
    items: z.array(AdminPushBroadcastHistoryItemSchema),
    totalCount: z.number().int().nonnegative(),
  })
  .passthrough();
export type AdminPushBroadcastHistoryResponse = z.infer<
  typeof AdminPushBroadcastHistoryResponseSchema
>;

export async function fetchAdminPushBroadcastHistory(
  skip = 0,
  take = 50,
): Promise<AdminPushBroadcastHistoryResponse> {
  const response = await apiClient.get(
    `backoffice/notifications/push/history?skip=${skip}&take=${take}`,
    {
      throwHttpErrors: false,
    },
  );
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el historial de notificaciones.',
    'No tienes permisos para ver el historial.',
  );
  return AdminPushBroadcastHistoryResponseSchema.parse(payload);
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
