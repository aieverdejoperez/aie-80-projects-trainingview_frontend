import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

const KYC_DISTRIBUTORS = 'backoffice/kyc/distributors';

export const DistributorViewSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  contactEmail: z.string().email(),
  totalLicensesGranted: z.number().int().nonnegative(),
  totalLicensesAssigned: z.number().int().nonnegative(),
  createdAt: z.string().datetime().optional(),
});

export type DistributorView = z.infer<typeof DistributorViewSchema>;

export const LicenseViewSchema = z.object({
  id: z.string().uuid(),
  licenseHash: z.string(),
  distributorUserId: z.string().uuid(),
  status: z.string(),
  assignedUserId: z.string().uuid().nullable().optional(),
  activatedAt: z.string().datetime().nullable().optional(),
});

export type LicenseView = z.infer<typeof LicenseViewSchema>;

export const DistributorUserViewSchema = z.object({
  userId: z.string().uuid(),
  name: z.string().optional(),
  lastname: z.string().optional(),
  email: z.string().email(),
  externalId: z.string(),
  licenseHash: z.string(),
  licenseStatus: z.string(),
  kycStatus: z.string(),
});

export type DistributorUserView = z.infer<typeof DistributorUserViewSchema>;

export const CreateDistributorRequestSchema = z.object({
  name: z.string().min(1),
  contactEmail: z.string().email(),
  totalLicensesGranted: z.number().int().positive(),
});

export type CreateDistributorRequest = z.infer<typeof CreateDistributorRequestSchema>;

export const CreateDistributorResponseSchema = z.object({
  distributor: DistributorViewSchema,
  initialPassword: z.string(),
});

export type CreateDistributorResponse = z.infer<typeof CreateDistributorResponseSchema>;

export async function fetchDistributors(): Promise<DistributorView[]> {
  const response = await apiClient.get(KYC_DISTRIBUTORS, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los distribuidores.',
    'No tienes permisos para ver los distribuidores.',
  );
  return z.array(DistributorViewSchema).parse(payload);
}

export async function fetchDistributorUsers(id: string): Promise<DistributorUserView[]> {
  const response = await apiClient.get(`${KYC_DISTRIBUTORS}/${id}/users`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudieron cargar los usuarios del distribuidor.',
    'No tienes permisos para ver los usuarios.',
  );
  return z.array(DistributorUserViewSchema).parse(payload);
}

export async function createDistributor(
  input: CreateDistributorRequest,
): Promise<CreateDistributorResponse> {
  const body = CreateDistributorRequestSchema.parse(input);
  const response = await apiClient.post(KYC_DISTRIBUTORS, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el distribuidor.',
    'No tienes permisos.',
  );
  return CreateDistributorResponseSchema.parse(payload);
}

export async function uploadDistributorCsv(id: string, file: File): Promise<void> {
  const formData = new FormData();
  formData.append('file', file);

  const response = await apiClient.post(`${KYC_DISTRIBUTORS}/${id}/upload-csv`, {
    body: formData,
    throwHttpErrors: false,
  });

  await readBackofficeJson<unknown>(
    response,
    'No se pudo procesar el archivo CSV.',
    'No tienes permisos.',
  );
}

export async function inviteAllDistributorUsers(id: string): Promise<void> {
  const response = await apiClient.post(`${KYC_DISTRIBUTORS}/${id}/invite-users`, {
    throwHttpErrors: false,
  });

  await readBackofficeJson<unknown>(
    response,
    'No se pudieron enviar las invitaciones.',
    'No tienes permisos.',
  );
}

export async function inviteSingleUser(userId: string): Promise<void> {
  const response = await apiClient.post(`${KYC_DISTRIBUTORS}/users/${userId}/invite`, {
    throwHttpErrors: false,
  });

  await readBackofficeJson<unknown>(
    response,
    'No se pudo enviar la invitación.',
    'No tienes permisos.',
  );
}
