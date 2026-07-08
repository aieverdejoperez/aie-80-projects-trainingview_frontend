import { apiClient } from '@shared/api';
import { z } from 'zod';
import { AuditLogViewSchema } from './audit-log.contract';
import { BackofficeMeResponseSchema } from './backoffice-auth.contract';

export const UserProfileSportSchema = z
  .object({
    sportProfileId: z.string().uuid(),
    sportId: z.number().int(),
    sportCode: z.string().min(1),
    isPrimary: z.boolean(),
    level: z.string().nullable(),
    weeklySessionsTarget: z.number().int().nullable(),
    preferredSessionDurationMin: z.number().int().nullable(),
    primaryGoal: z.string().nullable(),
    experienceYears: z.number().int().nullable(),
  })
  .strict();
export type UserProfileSport = z.infer<typeof UserProfileSportSchema>;

export const UserProfileTabProfileSchema = z
  .object({
    userId: z.string().uuid(),
    firstName: z.string(),
    lastName: z.string(),
    birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    phone: z.string().nullable(),
    avatarUrl: z.string().min(1).nullable(),
    timeZone: z.string().min(1),
    sports: z.array(UserProfileSportSchema),
  })
  .strict();
export type UserProfileTabProfile = z.infer<typeof UserProfileTabProfileSchema>;

export const UserRoleAssignmentSchema = z
  .object({
    roleCode: z.string(),
    isVerified: z.boolean(),
    isActive: z.boolean(),
    assignedAt: z.string().datetime(),
    deactivatedAt: z.string().datetime().nullable(),
  })
  .strict();
export type UserRoleAssignment = z.infer<typeof UserRoleAssignmentSchema>;

export const UserProfileTabResponseSchema = z
  .object({
    access: BackofficeMeResponseSchema,
    profile: UserProfileTabProfileSchema.nullable(),
    roleAssignments: z.array(UserRoleAssignmentSchema),
  })
  .strict();
export type UserProfileTabResponse = z.infer<typeof UserProfileTabResponseSchema>;

export const UserAuditLogPageResponseSchema = z
  .object({
    skip: z.number().int().nonnegative(),
    take: z.number().int().positive(),
    hasMore: z.boolean(),
    items: z.array(AuditLogViewSchema),
  })
  .strict();
export type UserAuditLogPageResponse = z.infer<typeof UserAuditLogPageResponseSchema>;

const UserDetailUnavailableTabBaseSchema = z
  .object({
    userId: z.string().uuid(),
    status: z.string().min(1),
    supported: z.boolean(),
    message: z.string().min(1),
  })
  .strict();
export const UserDetailUnavailableTabResponseSchema = UserDetailUnavailableTabBaseSchema.extend({
  tab: z.enum(['subscriptions', 'notes']),
});
export type UserDetailUnavailableTabResponse = z.infer<
  typeof UserDetailUnavailableTabResponseSchema
>;

export async function fetchAdminUserProfileTab(id: string): Promise<UserProfileTabResponse> {
  const response = await apiClient
    .get(`backoffice/users/${id}/profile`, { throwHttpErrors: false })
    .json();
  return UserProfileTabResponseSchema.parse(response);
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
  const response = await apiClient
    .get(`backoffice/users/${id}/audits?${search.toString()}`, { throwHttpErrors: false })
    .json();
  return UserAuditLogPageResponseSchema.parse(response);
}

export async function fetchAdminUserSubscriptionsTab(
  id: string,
): Promise<UserDetailUnavailableTabResponse> {
  const response = await apiClient
    .get(`backoffice/users/${id}/subscriptions`, { throwHttpErrors: false })
    .json();
  const base = UserDetailUnavailableTabBaseSchema.parse(response);
  return UserDetailUnavailableTabResponseSchema.parse({
    ...base,
    tab: 'subscriptions',
  });
}

export async function fetchAdminUserNotesTab(
  id: string,
): Promise<UserDetailUnavailableTabResponse> {
  const response = await apiClient
    .get(`backoffice/users/${id}/notes`, { throwHttpErrors: false })
    .json();
  const base = UserDetailUnavailableTabBaseSchema.parse(response);
  return UserDetailUnavailableTabResponseSchema.parse({
    ...base,
    tab: 'notes',
  });
}
