// BE-REAL: POST /backoffice/administrators y PUT /backoffice/administrators/{userId}
// existen en BackofficeApi (IdentityAccessAdministratorsEndpoints.cs).
// Módulo: añadir "administrators" a NEXT_PUBLIC_REAL_BACKOFFICE_MODULES para activar.

import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

const GROUP = 'backoffice/administrators';

export const BackofficeAdministratorRoleCodeSchema = z.string().min(1);
export type BackofficeAdministratorRoleCode = z.infer<typeof BackofficeAdministratorRoleCodeSchema>;

const AdministratorRoleViewSchema = z
  .object({
    id: z.string().min(1).optional(),
    roleCode: z.string(),
    isVerified: z.boolean(),
    isActive: z.boolean(),
  })
  .strict();

export const AdministratorViewSchema = z
  .object({
    userId: z.string().uuid(),
    email: z.string().email(),
    username: z.string(),
    accountStatus: z.string(),
    emailVerified: z.boolean(),
    createdAt: z.string(),
    updatedAt: z.string(),
    assignments: z.array(AdministratorRoleViewSchema),
  })
  .strict();

export type AdministratorView = z.infer<typeof AdministratorViewSchema>;

export const CreateAdministratorRequestSchema = z
  .object({
    email: z.string().email().max(200),
    username: z.string().min(1).max(80),
    password: z.string().min(1).max(200),
    roleCode: BackofficeAdministratorRoleCodeSchema.optional(),
  })
  .strict();

export type CreateAdministratorRequest = z.infer<typeof CreateAdministratorRequestSchema>;

export const UpdateAdministratorRequestSchema = z
  .object({
    email: z.string().email().max(200).optional(),
    username: z.string().min(1).max(80).optional(),
    password: z.string().min(1).max(200).optional(),
  })
  .strict();

export type UpdateAdministratorRequest = z.infer<typeof UpdateAdministratorRequestSchema>;

export async function createAdministrator(
  input: CreateAdministratorRequest,
): Promise<AdministratorView> {
  const body = CreateAdministratorRequestSchema.parse(input);
  const response = await apiClient.post(GROUP, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo crear el administrador.',
    'No tienes permisos para crear administradores.',
  );
  return AdministratorViewSchema.parse(payload);
}

export async function updateAdministrator(
  userId: string,
  input: UpdateAdministratorRequest,
): Promise<AdministratorView> {
  const body = UpdateAdministratorRequestSchema.parse(input);
  const response = await apiClient.put(`${GROUP}/${userId}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar el administrador.',
    'No tienes permisos para actualizar administradores.',
  );
  return AdministratorViewSchema.parse(payload);
}
