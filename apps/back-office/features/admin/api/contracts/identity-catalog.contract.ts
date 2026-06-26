// BE-REAL: GET /api/v1/backoffice/roles  → RoleCatalogRecord[]
//          GET /api/v1/backoffice/permissions → PermissionDefinition[]
// Fuente: BackofficeApi/Endpoints/IdentityAccess/IdentityAccessCatalogEndpoints.cs
// Módulo: añadir "roles" y "permissions" a NEXT_PUBLIC_REAL_BACKOFFICE_MODULES para activar.
// Útil para: UI de asignación de roles en administradores, filtros de usuario, panel de permisos.

import { apiClient } from '@shared/api';
import { z } from 'zod';

// ── Roles ────────────────────────────────────────────────────────────────────
// Espejo de IdentityAccess/Domain/IdentityAccessContracts.cs → RoleCatalogRecord.

export const RoleCatalogRecordSchema = z
  .object({
    id: z.number().int(),
    code: z.string(),
    displayName: z.string(),
    isEntityScoped: z.boolean(),
    requiresVerification: z.boolean(),
    isDefault: z.boolean(),
  })
  .strict();
export type RoleCatalogRecord = z.infer<typeof RoleCatalogRecordSchema>;

export async function fetchRoles(): Promise<RoleCatalogRecord[]> {
  const response = await apiClient.get('backoffice/roles', { throwHttpErrors: false }).json();
  return z.array(RoleCatalogRecordSchema).parse(response);
}

// ── Permissions ──────────────────────────────────────────────────────────────
// Espejo de SharedKernel/Authorization/PermissionDefinition.cs.
// Surface: 1 = Application, 2 = Backoffice.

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
  const response = await apiClient.get('backoffice/permissions', { throwHttpErrors: false }).json();
  return z.array(PermissionDefinitionSchema).parse(response);
}
