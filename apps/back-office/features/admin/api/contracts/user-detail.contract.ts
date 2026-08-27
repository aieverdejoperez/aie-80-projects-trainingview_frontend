import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';
import { AuditLogViewSchema } from './audit-log.contract';
import { BackofficeMeResponseSchema } from './backoffice-auth.contract';
import { SubscriptionRowSchema } from './comm-billing.contract';

export const UserProfileSportSchema = z
  .object({
    sportProfileId: z.string().uuid(),
    sportId: z.number().int(),
    sportCode: z.string().min(1),
    isPrimary: z.boolean(),
    level: z.string().nullable().default(null),
    weeklySessionsTarget: z.number().int().nullable().default(null),
    preferredSessionDurationMin: z.number().int().nullable().default(null),
    primaryGoal: z.string().nullable().default(null),
    experienceYears: z.number().int().nullable().default(null),
  })
  .passthrough();
export type UserProfileSport = z.infer<typeof UserProfileSportSchema>;

export const UserProfileTabProfileSchema = z
  .object({
    userId: z.string().uuid(),
    firstName: z.string(),
    lastName: z.string(),
    birthDate: z.string(),
    phone: z.string().nullable().default(null),
    avatarUrl: z.string().nullable().default(null),
    timeZone: z.string().min(1),
    bio: z.string().nullable().default(null),
    city: z.string().nullable().default(null),
    country: z.string().nullable().default(null),
    locale: z.string().optional(),
    pwaInstallPromptCount: z.number().int().optional(),
    lastPwaInstallPromptAt: z.string().nullable().default(null),
    sports: z.array(UserProfileSportSchema).default([]),
  })
  .passthrough();
export type UserProfileTabProfile = z.infer<typeof UserProfileTabProfileSchema>;

export const UserRoleAssignmentSchema = z
  .object({
    roleCode: z.string(),
    isVerified: z.boolean(),
    isActive: z.boolean(),
    assignedAt: z.string(),
    deactivatedAt: z.string().nullable().default(null),
  })
  .passthrough();
export type UserRoleAssignment = z.infer<typeof UserRoleAssignmentSchema>;

export const UserProfileTabResponseSchema = z
  .object({
    access: BackofficeMeResponseSchema,
    profile: UserProfileTabProfileSchema.nullable().optional(),
  })
  .passthrough();
export type UserProfileTabResponse = z.infer<typeof UserProfileTabResponseSchema>;

export const UserRoleAssignmentsTabResponseSchema = z
  .object({
    userId: z.string().uuid(),
    roleAssignments: z.array(UserRoleAssignmentSchema).default([]),
  })
  .passthrough();
export type UserRoleAssignmentsTabResponse = z.infer<typeof UserRoleAssignmentsTabResponseSchema>;

export const UserAuditLogPageResponseSchema = z
  .object({
    skip: z.number().int().nonnegative(),
    take: z.number().int().positive(),
    hasMore: z.boolean(),
    items: z.array(AuditLogViewSchema).default([]),
  })
  .passthrough();
export type UserAuditLogPageResponse = z.infer<typeof UserAuditLogPageResponseSchema>;

const UserDetailUnavailableTabBaseSchema = z.object({
  userId: z.string().uuid(),
  status: z.string().min(1),
  supported: z.boolean(),
  message: z.string().min(1),
});
export const UserDetailUnavailableTabResponseSchema = UserDetailUnavailableTabBaseSchema.extend({
  tab: z.enum(['notes']),
});
export type UserDetailUnavailableTabResponse = z.infer<
  typeof UserDetailUnavailableTabResponseSchema
>;

export const UserSubscriptionsTabResponseSchema = z
  .object({
    subscriptions: z.array(SubscriptionRowSchema).default([]),
  })
  .passthrough();
export type UserSubscriptionsTabResponse = z.infer<typeof UserSubscriptionsTabResponseSchema>;

export async function fetchAdminUserProfileTab(id: string): Promise<UserProfileTabResponse> {
  const response = await apiClient.get(`backoffice/users/${id}/profile`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar la pestaña Perfil.',
    'No tienes permisos para ver el perfil de este usuario.',
  );
  return UserProfileTabResponseSchema.parse(payload);
}

export async function fetchAdminUserRoleAssignmentsTab(
  id: string,
): Promise<UserRoleAssignmentsTabResponse> {
  const response = await apiClient.get(`backoffice/users/${id}/roles`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar la pestaña Roles.',
    'No tienes permisos para ver las asignaciones de roles de este usuario.',
  );
  return UserRoleAssignmentsTabResponseSchema.parse(payload);
}

export async function fetchAdminUserAuditLogPage(
  id: string,
  params: { skip?: number; take?: number; category?: string } = {},
): Promise<UserAuditLogPageResponse> {
  const search = new URLSearchParams();
  search.set('skip', String(params.skip ?? 0));
  search.set('take', String(params.take ?? 25));
  if (params.category?.trim()) {
    search.set('category', params.category.trim());
  }
  const response = await apiClient.get(`backoffice/users/${id}/audits?${search.toString()}`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar la pestaña Audit log.',
    'No tienes permisos para ver el audit log de este usuario.',
  );
  return UserAuditLogPageResponseSchema.parse(payload);
}

export async function fetchAdminUserSubscriptionsTab(
  id: string,
): Promise<UserSubscriptionsTabResponse> {
  const response = await apiClient.get(`backoffice/users/${id}/subscriptions`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar la pestaña Suscripciones.',
    'No tienes permisos para ver las suscripciones de este usuario.',
  );
  return UserSubscriptionsTabResponseSchema.parse(payload);
}

export async function fetchAdminUserNotesTab(
  id: string,
): Promise<UserDetailUnavailableTabResponse> {
  const response = await apiClient.get(`backoffice/users/${id}/notes`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar la pestaña Notas.',
    'No tienes permisos para ver las notas de este usuario.',
  );
  const base = UserDetailUnavailableTabBaseSchema.parse(payload);
  return UserDetailUnavailableTabResponseSchema.parse({
    ...base,
    tab: 'notes',
  });
}

export const PushSubscriptionViewSchema = z
  .object({
    endpoint: z
      .string()
      .nullish()
      .transform((val) => val ?? ''),
    createdAt: z
      .string()
      .nullish()
      .transform((val) => val ?? new Date().toISOString()),
  })
  .passthrough();
export type PushSubscriptionView = z.infer<typeof PushSubscriptionViewSchema>;

export const PushPermissionResponseViewSchema = z
  .object({
    id: z
      .string()
      .nullish()
      .transform(
        (val) =>
          val ??
          (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'temp-id'),
      ),
    deviceId: z
      .string()
      .nullish()
      .transform((val) => val ?? ''),
    permission: z
      .string()
      .nullish()
      .transform((val) => val ?? 'default'),
    respondedAt: z
      .string()
      .nullish()
      .transform((val) => val ?? new Date().toISOString()),
    userAgent: z.string().nullable().optional(),
  })
  .passthrough();
export type PushPermissionResponseView = z.infer<typeof PushPermissionResponseViewSchema>;

export async function fetchAdminUserPushSubscriptions(id: string): Promise<PushSubscriptionView[]> {
  const response = await apiClient.get(`backoffice/users/${id}/push-subscriptions`, {
    throwHttpErrors: false,
  });
  if (response.status === 404) {
    return [];
  }
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las suscripciones push.',
    'No tienes permisos para ver las suscripciones push de este usuario.',
  );
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { items?: unknown[] })?.items)
      ? (payload as { items: unknown[] }).items
      : [];
  return z.array(PushSubscriptionViewSchema).parse(rawList);
}

export async function fetchAdminUserPushPermissionResponses(
  id: string,
): Promise<PushPermissionResponseView[]> {
  const response = await apiClient.get(`backoffice/users/${id}/push-permission-responses`, {
    throwHttpErrors: false,
  });
  if (response.status === 404) {
    return [];
  }
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar las respuestas de permisos push.',
    'No tienes permisos para ver las respuestas de permisos push de este usuario.',
  );
  const rawList = Array.isArray(payload)
    ? payload
    : Array.isArray((payload as { items?: unknown[] })?.items)
      ? (payload as { items: unknown[] }).items
      : [];
  return z.array(PushPermissionResponseViewSchema).parse(rawList);
}

export const UserDeviceViewSchema = z
  .object({
    id: z.string(),
    userId: z.string().nullable().optional(),
    deviceId: z.string(),
    deviceType: z.string(),
    platform: z.string(),
    browser: z.string(),
    userAgent: z.string().nullable().optional(),
    isStandalone: z.boolean(),
    installedAt: z.string().nullable().optional(),
    installationSource: z.string().nullable().optional(),
    screenResolution: z.string().nullable().optional(),
    language: z.string().nullable().optional(),
    timeZone: z.string().nullable().optional(),
    firstSeenAt: z.string(),
    linkedAt: z.string().nullable().optional(),
    lastSeenAt: z.string(),
    pushEndpoint: z.string().nullable().optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
  })
  .passthrough();
export type UserDeviceView = z.infer<typeof UserDeviceViewSchema>;

export async function fetchAdminUserDevices(id: string): Promise<UserDeviceView[]> {
  const response = await apiClient.get(`backoffice/users/${id}/devices`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los dispositivos del usuario.',
    'No tienes permisos para ver los dispositivos de este usuario.',
  );
  return z.array(UserDeviceViewSchema).parse(payload);
}

export interface PushNotificationActionDto {
  action: string;
  title: string;
  icon?: string;
}

export interface SendAdminPushNotificationCommand {
  title: string;
  message: string;
  url?: string;
  image?: string;
  badge?: string;
  tag?: string;
  renotify?: boolean;
  silent?: boolean;
  requireInteraction?: boolean;
  vibrate?: number[];
  actions?: PushNotificationActionDto[];
  actionUrls?: Record<string, string>;
  badgeCount?: number;
  extraData?: Record<string, unknown>;
  targetEndpoint?: string;
}

export async function sendAdminUserPushNotification(
  id: string,
  command: SendAdminPushNotificationCommand,
): Promise<void> {
  const response = await apiClient.post(`backoffice/users/${id}/push-notifications`, {
    json: command,
    throwHttpErrors: false,
  });

  if (response.status !== 204) {
    await readBackofficeJson<unknown>(
      response,
      'No se pudo enviar la notificación push.',
      'No tienes permisos para enviar notificaciones push a este usuario.',
    );
  }
}
