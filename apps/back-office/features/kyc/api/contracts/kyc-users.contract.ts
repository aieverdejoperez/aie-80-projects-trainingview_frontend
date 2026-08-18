import { z } from 'zod';

export const userRoleAssignmentSchema = z.object({
  roleCode: z.string(),
  isVerified: z.boolean(),
  isActive: z.boolean(),
});

export const kycUserCatalogSchema = z.object({
  userId: z.string().uuid(),
  email: z.string(),
  username: z.string(),
  accountStatus: z.string(),
  emailVerified: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  assignments: z.array(userRoleAssignmentSchema),
  hasActiveSession: z.boolean(),
  lastLoginAt: z.string().nullable().optional(),
  externalId: z.string().nullable().optional(),
  kycStatus: z.string(),
});

export type KycUserCatalog = z.infer<typeof kycUserCatalogSchema>;

export const kycUsersListSchema = z.array(kycUserCatalogSchema);
