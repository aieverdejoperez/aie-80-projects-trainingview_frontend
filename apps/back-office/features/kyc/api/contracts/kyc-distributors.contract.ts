import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

const KYC_DISTRIBUTORS = 'kyc/distributors';

export const DistributorViewSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    contactEmail: z.string().email(),
    totalLicensesGranted: z.number().int().nonnegative(),
    totalLicensesAssigned: z.number().int().nonnegative(),
    createdAt: z.string().datetime().optional(),
  })
  .strict();

export type DistributorView = z.infer<typeof DistributorViewSchema>;

export const LicenseViewSchema = z
  .object({
    id: z.string().uuid(),
    licenseHash: z.string(),
    distributorUserId: z.string().uuid(),
    status: z.string(),
    assignedUserId: z.string().uuid().nullable().optional(),
    activatedAt: z.string().datetime().nullable().optional(),
  })
  .strict();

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

export const CreateDistributorRequestSchema = z
  .object({
    name: z.string().min(1),
    contactEmail: z.string().email(),
    totalLicensesGranted: z.number().int().positive(),
  })
  .strict();

export type CreateDistributorRequest = z.infer<typeof CreateDistributorRequestSchema>;

export const CreateDistributorResponseSchema = z
  .object({
    distributorId: z.string().uuid(),
    generatedPassword: z.string(),
  })
  .strict();

export type CreateDistributorResponse = z.infer<typeof CreateDistributorResponseSchema>;

export async function fetchDistributors(): Promise<DistributorView[]> {
  const response = await apiClient.get(KYC_DISTRIBUTORS, { throwHttpErrors: false }).json();
  return z.array(DistributorViewSchema).parse(response);
}

export async function fetchDistributorUsers(id: string): Promise<DistributorUserView[]> {
  const response = await apiClient
    .get(`${KYC_DISTRIBUTORS}/${id}/users`, { throwHttpErrors: false })
    .json();
  return z.array(DistributorUserViewSchema).parse(response);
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

  if (!response.ok) {
    throw new Error('No se pudo procesar el archivo CSV.');
  }
}

export async function inviteAllDistributorUsers(id: string): Promise<void> {
  const response = await apiClient.post(`${KYC_DISTRIBUTORS}/${id}/invite-users`, {
    throwHttpErrors: false,
  });

  if (!response.ok) {
    throw new Error('No se pudieron enviar las invitaciones.');
  }
}

export async function inviteSingleUser(userId: string): Promise<void> {
  const response = await apiClient.post(`kyc/users/${userId}/invite`, {
    throwHttpErrors: false,
  });

  if (!response.ok) {
    throw new Error('No se pudo enviar la invitación.');
  }
}
