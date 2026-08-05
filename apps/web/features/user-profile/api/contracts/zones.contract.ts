// API contract — zonas de intensidad del perfil deportivo del usuario.
//
//   GET /api/v1/users/me/sports/{sportProfileId}/zones          → UserIntensityZoneView[]
//   PUT /api/v1/users/me/sports/{sportProfileId}/zones/{zoneId} → UserIntensityZoneView[]
//
// ── REAL-BE (NO frontend-first) ────────────────────────────────────────────────
// Verdad leída en el C#, no en el OpenAPI (el host infra-documenta: hay `.Produces`
// que mienten sobre la forma real). Fuentes:
//   backend/src/Apps/AppApi/Endpoints/UserProfile/UserProfileEndpoints.cs
//   backend/src/Modules/UserProfile/Application/Sports/GetZones/*
//   backend/src/Modules/UserProfile/Application/Sports/UpdateZone/*
//   backend/src/Modules/UserProfile/Persistence/UserProfileRepository.cs
//
// ⚠️ Z1 · El PUT declara `.Produces<UserIntensityZoneView>(200)` en SINGULAR, pero
//    `UpdateZone.Execute` devuelve `OperationResult<IReadOnlyList<UserIntensityZoneView>>`
//    y el endpoint hace `result.ToHttpResult()` → la respuesta REAL es la LISTA COMPLETA
//    de zonas del deporte, ya reordenada por (metricCode, zoneNumber). Manda el C#: ambos
//    verbos parsean lista. Esto además nos ahorra el refetch tras guardar.
//
// ⚠️ Z2 · `zoneColorHex`: la DataAnnotation del request acepta #RGB y #RRGGBB, pero
//    `UserProfileRepository.UpdateZoneAsync` rechaza cualquier hex cuyo `Length != 7`
//    devolviendo `null` → el use case lo traduce a 400 `zone_not_found` ("La zona no
//    existe."), un mensaje que no tiene NADA que ver con la causa. El contrato exige
//    #RRGGBB para que ese 400 engañoso sea imposible desde el FE. El backend guarda el
//    hex en MAYÚSCULAS: lo devuelto puede diferir en casing de lo enviado.
//
// ⚠️ Z3 · El backend NO impone invariante lowerValue <= upperValue ni continuidad entre
//    zonas. No se inventa aquí: el contrato valida FORMA, no reglas de dominio que el
//    dueño del modelo no ha declarado.
//
// ⚠️ Z4 · NO existe campo de carga. El glosario es explícito: la carga es SIEMPRE
//    derivada y jamás se persiste como entidad. Una zona son nombre + color + rango.
//
// Errores: `ToHttpResult` devuelve 400 `{ errorCode, errorMessage }` — el shape que
// `normalizeApiError` ya sabe leer (code ← errorCode, message ← errorMessage).

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

/** #RRGGBB. Estricto a 7 caracteres: ver Z2 en la cabecera. */
export const ZONE_COLOR_HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

/**
 * Una zona de intensidad del usuario para un (deporte, métrica).
 * Espejo 1:1 de `UserIntensityZoneView` (record C#, serializado camelCase).
 */
export const UserIntensityZoneSchema = z
  .object({
    zoneId: z.string().uuid(),
    sportId: z.number().int(),
    /** Métrica a la que pertenece la zona: 'hr', 'pace_100m', 'power'… La define el catálogo. */
    metricCode: z.string().min(1),
    zoneNumber: z.number().int(),
    zoneName: z.string(),
    zoneColorHex: z.string(),
    /** `decimal?` en C#: número o null explícito (el host no omite nulls). */
    lowerValue: z.number().nullable(),
    upperValue: z.number().nullable(),
    /** 'template' al copiarse del catálogo, 'user' tras editarla. String libre en BD. */
    source: z.string(),
  })
  .strict();
export type UserIntensityZone = z.infer<typeof UserIntensityZoneSchema>;

export const UserIntensityZoneListSchema = z.array(UserIntensityZoneSchema);

/** Body del PUT — espejo de `UpdateIntensityZoneRequest` (record C#). */
export const UpdateIntensityZoneRequestSchema = z
  .object({
    zoneName: z.string().trim().min(1).max(80),
    zoneColorHex: z.string().regex(ZONE_COLOR_HEX_PATTERN),
    lowerValue: z.number().nullable(),
    upperValue: z.number().nullable(),
  })
  .strict();
export type UpdateIntensityZoneRequest = z.infer<typeof UpdateIntensityZoneRequestSchema>;

function zonesPath(sportProfileId: string): string {
  return `users/me/sports/${encodeURIComponent(sportProfileId)}/zones`;
}

/** GET — zonas del deporte, ordenadas por (metricCode, zoneNumber) desde el backend. */
export async function getSportZones(sportProfileId: string): Promise<UserIntensityZone[]> {
  try {
    const response = await apiClient.get(zonesPath(sportProfileId)).json();
    return UserIntensityZoneListSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export interface UpdateSportZoneInput {
  sportProfileId: string;
  zoneId: string;
  body: UpdateIntensityZoneRequest;
}

/**
 * PUT — guarda UNA zona y devuelve el set COMPLETO ya persistido (ver Z1).
 * Quien llama puede sembrar la caché con el resultado sin un GET extra.
 */
export async function updateSportZone({
  sportProfileId,
  zoneId,
  body,
}: UpdateSportZoneInput): Promise<UserIntensityZone[]> {
  const parsed = UpdateIntensityZoneRequestSchema.parse(body);
  try {
    const response = await apiClient
      .put(`${zonesPath(sportProfileId)}/${encodeURIComponent(zoneId)}`, {
        json: parsed,
      })
      .json();
    return UserIntensityZoneListSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
