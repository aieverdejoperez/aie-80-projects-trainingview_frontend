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
//
// ⚠️ MIGRADO A JSONB ⚠️
// Las zonas ahora viajan como un documento estructurado (UserIntensityZoneEntryView).
// El frontend envia TODO el set de zonas en un PUT (ReplaceZonesRequest)
// y el backend reemplaza el documento entero. No hay altas/bajas aisladas.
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
 * Rango para una métrica específica de la zona.
 */
export const UserIntensityZoneMetricRangeSchema = z
  .object({
    metricId: z.string().uuid(),
    metricCode: z.string().min(1),
    lowerValue: z.number().nullable(),
    upperValue: z.number().nullable(),
  })
  .strict();
export type UserIntensityZoneMetricRange = z.infer<typeof UserIntensityZoneMetricRangeSchema>;

export function subzoneLabel(zoneNumber: number, sequenceOrder: number, totalSiblings: number) {
  if (totalSiblings === 1) return `Z${zoneNumber}`;
  const char = String.fromCharCode('A'.charCodeAt(0) + sequenceOrder);
  return `Z${zoneNumber}${char}`;
}

/**
 * Una zona de intensidad del usuario.
 * Espejo 1:1 de `UserIntensityZoneEntryView` (record C#, serializado camelCase).
 */
export const UserIntensityZoneSchema = z
  .object({
    zoneId: z.string().uuid(),
    sequenceOrder: z.number().int(),
    zoneNumber: z.number().int(),
    subzoneCode: z.string().nullable(),
    label: z.string(),
    colorHex: z.string().regex(ZONE_COLOR_HEX_PATTERN),
    loadFactor: z.number(),
    metricRanges: z.array(UserIntensityZoneMetricRangeSchema),
  })
  .strict();
export type UserIntensityZone = z.infer<typeof UserIntensityZoneSchema>;

export const UserIntensityZoneListSchema = z.array(UserIntensityZoneSchema);

/**
 * Body del PUT en bloque.
 * Espejo de `ReplaceZonesRequest` (record C#).
 */
export const ReplaceZonesRequestSchema = z
  .object({
    zones: UserIntensityZoneListSchema,
  })
  .strict();
export type ReplaceZonesRequest = z.infer<typeof ReplaceZonesRequestSchema>;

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

export interface ReplaceSportZonesInput {
  sportProfileId: string;
  body: ReplaceZonesRequest;
}

/**
 * PUT - Reemplaza TODAS las zonas del deporte y devuelve el set COMPLETO ya persistido.
 * Quien llama puede sembrar la caché con el resultado sin un GET extra.
 */
export async function replaceSportZones({
  sportProfileId,
  body,
}: ReplaceSportZonesInput): Promise<UserIntensityZone[]> {
  const parsed = ReplaceZonesRequestSchema.parse(body);
  try {
    const response = await apiClient
      .put(zonesPath(sportProfileId), { json: parsed })
      .json();
    return UserIntensityZoneListSchema.parse(response);
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
