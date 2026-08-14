import { readBackofficeJson } from '@/lib/admin/api-error';
import { apiClient } from '@shared/api';
import { z } from 'zod';

const LEGACY_GROUP = 'backoffice';
const CATALOG_GROUP = 'backoffice/catalog';

// Legacy surface kept for compatibility.
export const RoleCatalogRecordSchema = z
  .object({
    id: z.number().int(),
    code: z.string(),
    displayName: z.string(),
    isEntityScoped: z.boolean(),
    requiresVerification: z.boolean(),
    isDefault: z.boolean(),
    isBackofficeRole: z.boolean(),
  })
  .strict();
export type RoleCatalogRecord = z.infer<typeof RoleCatalogRecordSchema>;

export async function fetchRoles(): Promise<RoleCatalogRecord[]> {
  const response = await apiClient.get(`${LEGACY_GROUP}/roles`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el catálogo de roles.',
    'No tienes permisos para ver el catálogo de roles.',
  );
  return z.array(RoleCatalogRecordSchema).parse(payload);
}

export const PermissionSurfaceSchema = z.union([z.literal(1), z.literal(2)]);
export type PermissionSurface = z.infer<typeof PermissionSurfaceSchema>;

export const PermissionDefinitionSchema = z
  .object({
    code: z.string(),
    module: z.string(),
    surface: PermissionSurfaceSchema,
    description: z.string(),
  })
  .strict();
export type PermissionDefinition = z.infer<typeof PermissionDefinitionSchema>;

export async function fetchPermissions(): Promise<PermissionDefinition[]> {
  const response = await apiClient.get(`${LEGACY_GROUP}/permissions`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el catálogo de permisos.',
    'No tienes permisos para ver el catálogo de permisos.',
  );
  return z.array(PermissionDefinitionSchema).parse(payload);
}

// New catalog surface.
export const RoleCatalogTranslationSchema = z
  .object({
    locale: z.string().min(1),
    displayName: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .strict();
export type RoleCatalogTranslation = z.infer<typeof RoleCatalogTranslationSchema>;

export const RoleCatalogTextRecordSchema = z
  .object({
    id: z.number().int(),
    code: z.string().min(1),
    displayName: z.string().min(1),
    isEntityScoped: z.boolean(),
    requiresVerification: z.boolean(),
    isDefault: z.boolean(),
    isBackofficeRole: z.boolean(),
    translations: z.array(RoleCatalogTranslationSchema),
  })
  .strict();
export type RoleCatalogTextRecord = z.infer<typeof RoleCatalogTextRecordSchema>;

export const PermissionCatalogTranslationSchema = z
  .object({
    locale: z.string().min(1),
    description: z.string().min(1),
    updatedAt: z.string().min(1),
  })
  .strict();
export type PermissionCatalogTranslation = z.infer<typeof PermissionCatalogTranslationSchema>;

export const PermissionCatalogTextRecordSchema = z
  .object({
    id: z.number().int(),
    code: z.string().min(1),
    module: z.string().min(1),
    description: z.string().min(1),
    translations: z.array(PermissionCatalogTranslationSchema),
  })
  .strict();
export type PermissionCatalogTextRecord = z.infer<typeof PermissionCatalogTextRecordSchema>;

export const BackofficeCatalogSyncStatusSchema = z
  .object({
    hasDrift: z.boolean(),
    missingRoleCodes: z.array(z.string()),
    missingPermissionCodes: z.array(z.string()),
    driftedRoleCodes: z.array(z.string()),
    driftedPermissionCodes: z.array(z.string()),
    extraRoleCodes: z.array(z.string()),
    extraPermissionCodes: z.array(z.string()),
  })
  .strict();
export type BackofficeCatalogSyncStatus = z.infer<typeof BackofficeCatalogSyncStatusSchema>;

export const BackofficeCatalogSyncResultSchema = z
  .object({
    syncedAtUtc: z.string().min(1),
    upsertedRoleCount: z.number().int(),
    upsertedPermissionCount: z.number().int(),
    before: BackofficeCatalogSyncStatusSchema,
    after: BackofficeCatalogSyncStatusSchema,
  })
  .strict();
export type BackofficeCatalogSyncResult = z.infer<typeof BackofficeCatalogSyncResultSchema>;

export const UpdateRoleDescriptionRequestSchema = z
  .object({
    displayName: z.string().trim().min(1, 'El nombre visible es obligatorio'),
  })
  .strict();
export type UpdateRoleDescriptionRequest = z.infer<typeof UpdateRoleDescriptionRequestSchema>;

export const UpsertRoleTranslationRequestSchema = z
  .object({
    displayName: z.string().trim().min(1, 'El nombre visible es obligatorio'),
  })
  .strict();
export type UpsertRoleTranslationRequest = z.infer<typeof UpsertRoleTranslationRequestSchema>;

export const UpdatePermissionDescriptionRequestSchema = z
  .object({
    description: z.string().trim().min(1, 'La descripción es obligatoria'),
  })
  .strict();
export type UpdatePermissionDescriptionRequest = z.infer<
  typeof UpdatePermissionDescriptionRequestSchema
>;

export const UpsertPermissionTranslationRequestSchema = z
  .object({
    description: z.string().trim().min(1, 'La descripción es obligatoria'),
  })
  .strict();
export type UpsertPermissionTranslationRequest = z.infer<
  typeof UpsertPermissionTranslationRequestSchema
>;

export async function fetchRoleCatalog(): Promise<RoleCatalogTextRecord[]> {
  const response = await apiClient.get(`${CATALOG_GROUP}/roles`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el catálogo de roles.',
    'No tienes permisos para ver el catálogo de roles.',
  );
  return z.array(RoleCatalogTextRecordSchema).parse(payload);
}

export async function fetchPermissionCatalog(): Promise<PermissionCatalogTextRecord[]> {
  const response = await apiClient.get(`${CATALOG_GROUP}/permissions`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el catálogo de permisos.',
    'No tienes permisos para ver el catálogo de permisos.',
  );
  return z.array(PermissionCatalogTextRecordSchema).parse(payload);
}

export async function updateRoleDescription(
  id: number,
  input: UpdateRoleDescriptionRequest,
): Promise<RoleCatalogTextRecord> {
  const body = UpdateRoleDescriptionRequestSchema.parse(input);
  const response = await apiClient.put(`${CATALOG_GROUP}/roles/${id}/description`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la descripción del rol.',
    'No tienes permisos para actualizar la descripción de los roles.',
  );
  return RoleCatalogTextRecordSchema.parse(payload);
}

export async function upsertRoleTranslation(
  id: number,
  locale: string,
  input: UpsertRoleTranslationRequest,
): Promise<RoleCatalogTranslation> {
  const body = UpsertRoleTranslationRequestSchema.parse(input);
  const response = await apiClient.post(`${CATALOG_GROUP}/roles/${id}/translations/${locale}`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo guardar la traducción del rol.',
    'No tienes permisos para guardar traducciones de roles.',
  );
  return RoleCatalogTranslationSchema.parse(payload);
}

export async function updatePermissionDescription(
  id: number,
  input: UpdatePermissionDescriptionRequest,
): Promise<PermissionCatalogTextRecord> {
  const body = UpdatePermissionDescriptionRequestSchema.parse(input);
  const response = await apiClient.put(`${CATALOG_GROUP}/permissions/${id}/description`, {
    json: body,
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo actualizar la descripción del permiso.',
    'No tienes permisos para actualizar la descripción de los permisos.',
  );
  return PermissionCatalogTextRecordSchema.parse(payload);
}

export async function upsertPermissionTranslation(
  id: number,
  locale: string,
  input: UpsertPermissionTranslationRequest,
): Promise<PermissionCatalogTranslation> {
  const body = UpsertPermissionTranslationRequestSchema.parse(input);
  const response = await apiClient.post(
    `${CATALOG_GROUP}/permissions/${id}/translations/${locale}`,
    {
      json: body,
      throwHttpErrors: false,
    },
  );
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo guardar la traducción del permiso.',
    'No tienes permisos para guardar traducciones de permisos.',
  );
  return PermissionCatalogTranslationSchema.parse(payload);
}

export async function fetchCatalogSyncStatus(): Promise<BackofficeCatalogSyncStatus> {
  const response = await apiClient.get(`${CATALOG_GROUP}-sync`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo cargar el estado de sincronización del catálogo.',
    'No tienes permisos para ver el estado de sincronización del catálogo.',
  );
  return BackofficeCatalogSyncStatusSchema.parse(payload);
}

export async function syncCatalog(): Promise<BackofficeCatalogSyncResult> {
  const response = await apiClient.post(`${CATALOG_GROUP}-sync`, {
    throwHttpErrors: false,
  });
  const payload = await readBackofficeJson<unknown>(
    response,
    'No se pudo sincronizar el catálogo.',
    'No tienes permisos para sincronizar el catálogo.',
  );
  return BackofficeCatalogSyncResultSchema.parse(payload);
}
