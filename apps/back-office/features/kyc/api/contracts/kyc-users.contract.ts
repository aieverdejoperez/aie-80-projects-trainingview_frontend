import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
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
  hasActiveSession: z.boolean().optional(),
  lastLoginAt: z.string().nullable().optional(),
  externalId: z.string().nullable().optional(),
  kycStatus: z.string().optional(),
});

export type KycUserCatalog = z.infer<typeof kycUserCatalogSchema>;

export const kycUsersListSchema = z.array(kycUserCatalogSchema);

export async function fetchKycUsers(): Promise<KycUserCatalog[]> {
  const response = await apiClient.get('backoffice/users', {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los usuarios KYC.',
    'No tienes permisos para ver los usuarios.',
  );
  return kycUsersListSchema.parse(payload);
}
