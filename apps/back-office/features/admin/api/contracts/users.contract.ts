// API contract: Admin users management (R025.C02 EJ-06)
// Detalle: R025_BACKOFFICE_SPEC.md §4.2 + PRD §22.3.2.
//
// ENDURECIDO strict-by-default (réplica del patrón de referencia
// apps/app/features/account/api/contracts/profile.contract.ts).
//
// ── Verdad FE↔BE ────────────────────────────────────────────────────────────
//   FE-FIRST · El BackofficeApi real NO expone `GET backoffice/users` (gestión de
//     usuarios fin). Lo más cercano es `POST/PUT backoffice/administrators`
//     (CreateAdministrator/UpdateAdministrator), shape distinto y solo para admins.
//     Este contrato (lista + drawer + mutations RGPD) es del diseño R025.C02 y va
//     contra el mock (MOCK_USERS_DATASET). → strict-match al mock.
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

export async function fetchAdminUserList(
  params: AdminUserListRequest,
): Promise<AdminUserListResponse> {
  const parsed = AdminUserListRequestSchema.parse(params);
  const search = new URLSearchParams();
  if (parsed.cursor) search.set('cursor', parsed.cursor);
  search.set('limit', String(parsed.limit));
  if (parsed.q) search.set('q', parsed.q);
  if (parsed.role) search.set('role', parsed.role);
  if (parsed.status) search.set('status', parsed.status);
  if (parsed.plan) search.set('plan', parsed.plan);
  if (parsed.country) search.set('country', parsed.country);
  if (parsed.kyc) search.set('kyc', parsed.kyc);
  if (parsed.twoFA !== undefined) search.set('twoFA', String(parsed.twoFA));
  search.set('sort', parsed.sort);
  const response = await apiClient
    .get(`backoffice/users?${search.toString()}`, { throwHttpErrors: false })
    .json();
  return AdminUserListResponseSchema.parse(response);
}

// ─── Detalle (drawer) ────────────────────────────────────────────

export const AdminUserDetailSchema = AdminUserListItemSchema.extend({
  phone: z.string().nullable(),
  locale: z.string(),
  timezone: z.string(),
  isMinor: z.boolean(),
  initialIntent: z.enum(['athlete', 'pro', 'business']).nullable(),
  subscriptionsCount: z.number().int().nonnegative(),
  reviewsReceived: z.number().int().nonnegative(),
  reportsReceived: z.number().int().nonnegative(),
  internalNotes: z.string(),
}).strict();
export type AdminUserDetail = z.infer<typeof AdminUserDetailSchema>;

export async function fetchAdminUserDetail(id: string): Promise<AdminUserDetail> {
  const response = await apiClient.get(`backoffice/users/${id}`, { throwHttpErrors: false }).json();
  return AdminUserDetailSchema.parse(response);
}

// ─── Mutations ───────────────────────────────────────────────────

export const AdminUserSuspendRequestSchema = z
  .object({
    reason: z.string().min(10).max(500),
  })
  .strict();

export async function adminUserSuspend(id: string, reason: string): Promise<void> {
  await apiClient.post(`backoffice/users/${id}/suspend`, {
    json: { reason },
    throwHttpErrors: false,
  });
}

export async function adminUserReactivate(id: string): Promise<void> {
  await apiClient.post(`backoffice/users/${id}/reactivate`, {
    throwHttpErrors: false,
  });
}

export async function adminUserForce2FAReset(id: string): Promise<void> {
  await apiClient.post(`backoffice/users/${id}/force-2fa-reset`, {
    throwHttpErrors: false,
  });
}

export async function adminUserForceLogout(id: string): Promise<void> {
  await apiClient.post(`backoffice/users/${id}/force-logout`, {
    throwHttpErrors: false,
  });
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
  await apiClient.post(`backoffice/users/${id}/anonymize`, {
    json: { reason },
    throwHttpErrors: false,
  });
}

// ─── Bulk ────────────────────────────────────────────────────────

export const AdminUserBulkActionSchema = z.enum([
  'suspend',
  'broadcast_inapp',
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
