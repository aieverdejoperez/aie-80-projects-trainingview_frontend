// API contract — zonas y SUBZONAS de intensidad del perfil deportivo del usuario.
//
// Pantalla: /season/{seasonSlug}/performance → pestaña «Zonas y perfil» → panel
// «Configuración de zonas de intensidad» (Figma 19742:38).
//
// Rutas de este recurso (el prefijo /api/v1 lo añade apiClient):
//   GET    users/me/sports/{spid}/zones                                    → set completo
//   PUT    users/me/sports/{spid}/zones                                    → set completo  [LOTE · FE-first]
//   PUT    users/me/sports/{spid}/zones/{zoneId}                           → set completo  [existe hoy]
//   POST   users/me/sports/{spid}/zones/groups                             → set completo  [alta zona · FE-first]
//   DELETE users/me/sports/{spid}/zones/groups/{zoneNumber}                → set completo  [baja zona · FE-first]
//   POST   users/me/sports/{spid}/zones/groups/{zoneNumber}/subzones       → set completo  [alta subzona · FE-first]
//   DELETE users/me/sports/{spid}/zones/groups/{zoneNumber}/subzones/{idx} → set completo  [baja subzona · FE-first]
//
// TODOS los verbos responden con el SET COMPLETO ya persistido. No es capricho: es
// lo que ya hace el PUT real (Z1) y es la única forma de que un alta o una baja
// devuelvan la renumeración/reletrado que provocan sin obligar a un GET extra.
//
// ── MITAD REAL-BE (leída en el C#, no en el OpenAPI) ──────────────────────────
//   backend/src/Apps/AppApi/Endpoints/UserProfile/UserProfileEndpoints.cs
//   backend/src/Modules/UserProfile/Application/Sports/GetZones/*
//   backend/src/Modules/UserProfile/Application/Sports/UpdateZone/*
//   backend/src/Modules/UserProfile/Persistence/UserProfileRepository.cs
//
// ⚠️ Z1 · El PUT declara `.Produces<UserIntensityZoneView>(200)` en SINGULAR, pero
//    `UpdateZone.Execute` devuelve `OperationResult<IReadOnlyList<UserIntensityZoneView>>`
//    y el endpoint hace `result.ToHttpResult()` → la respuesta REAL es la LISTA COMPLETA
//    de zonas del deporte. Manda el C#: todos los verbos de aquí parsean lista.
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
//    dueño del modelo no ha declarado. El panel las señala como AVISO, no como bloqueo.
//
// ── MITAD FRONTEND-FIRST · GAP BACKEND ────────────────────────────────────────
// El rediseño 19742:38 pide cuatro capacidades que el backend NO expone todavía:
// alta/baja de zona, subzonas, la métrica «factor de carga» y guardado en lote.
// Este archivo `.strict()` + los handlers MSW de `../mocks/handlers.ts` + su test
// SON la especificación ejecutable de esas cuatro. Se construyen igual que
// messaging y permissions: el diseño manda y el contrato se declara.
//
// 📘 GUÍA DE INTEGRACIÓN COMPLETA (endpoints, reglas, códigos de error, plan de
//    conexión): apps/web/docs/specs/ZONES_BACKEND_ALIGNMENT.md.
//    Ese documento manda; este archivo es su versión ejecutable.
//
// ⚠️ Z4 · FACTOR DE CARGA — decisión revisada, léela antes de tocarla.
//    La versión anterior de este contrato afirmaba «NO existe campo de carga: la
//    carga es SIEMPRE derivada y jamás se persiste», y por eso el panel omitía la
//    columna que el diseño pide. Esa lectura confundía dos cosas distintas:
//      · la CARGA de una sesión (TSS/load score) — sí, siempre derivada, sigue sin
//        persistirse y este contrato no la toca;
//      · el FACTOR DE CARGA de una zona — el coeficiente 0-100 «uds» que define
//        cuánto pesa un minuto en esa zona. Es una ENTRADA de la derivación, no su
//        salida. Sin él, la carga no se puede derivar de ninguna manera.
//    El diseño edita lo segundo, no lo primero, y no contradice el glosario: lo
//    completa. Modelarlo NO necesita campo nuevo — es una métrica más, con su
//    `metricCode: 'load_factor'` y su unidad `uds`, exactamente igual que 'hr' o
//    'power'. Cero cambios de shape, y el día que el catálogo publique la métrica
//    la columna aparece sola. Ver ZONES_BACKEND_ALIGNMENT.md §4.
//
// ⚠️ Z5 · SUBZONAS — cómo se amplía la clave natural.
//    Hoy una fila se identifica por (metricCode, zoneNumber) con `zoneNumber` entero.
//    El diseño necesita varias filas dentro de la MISMA zona (Z1A, Z1B). La clave
//    pasa a ser (metricCode, zoneNumber, subzoneIndex), con `subzoneIndex` entero
//    ≥ 1. Se descartaron dos alternativas:
//      · `zoneNumber` decimal (1.1, 1.2) — rompe el orden entero que ya usan el
//        catálogo, los gráficos y `--color-zone-N`, y 1.10 < 1.9 al ordenar;
//      · zona hija con `parentZoneId` — árbol de profundidad fija 2 disfrazado de
//        árbol arbitrario; invita a Z1A1 y a un backend recursivo que nadie quiere.
//    `subzoneIndex` es aditivo y RETROCOMPATIBLE: el campo es opcional con default
//    1, así que el payload que el backend sirve HOY (sin el campo) parsea como «una
//    subzona» y la pantalla ya funciona antes de que backend mueva un dedo.
//
// ⚠️ Z6 · LAS LETRAS NO SE PERSISTEN. A/B/C son una función pura de la posición:
//    una zona con una sola subzona se muestra «Z1»; con dos o más, «Z1A», «Z1B»…
//    El backend guarda `subzoneIndex`, nunca la letra. Consecuencia buscada: borrar
//    Z1A convierte a Z1B en «Z1» sin que nadie renombre nada. Ver `subzoneLabel`.
//
// Errores: `ToHttpResult` devuelve 400 `{ errorCode, errorMessage }` — el shape que
// `normalizeApiError` ya sabe leer (code ← errorCode, message ← errorMessage).

import { z } from 'zod';

import { normalizeApiError } from '@/lib/api/api-error';
import { apiClient } from '@/lib/api/client';

/** #RRGGBB. Estricto a 7 caracteres: ver Z2 en la cabecera. */
export const ZONE_COLOR_HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

/**
 * Código de la métrica «factor de carga» (Z4). Es una métrica del catálogo como
 * cualquier otra; se nombra aquí como constante para que el panel y los mocks no
 * la escriban a mano y se desincronicen por una errata.
 */
export const LOAD_FACTOR_METRIC_CODE = 'load_factor';

/**
 * Una zona de intensidad del usuario para un (deporte, métrica, zona, subzona).
 * Espejo de `UserIntensityZoneView` (record C#, serializado camelCase) + `subzoneIndex`.
 */
export const UserIntensityZoneSchema = z
  .object({
    zoneId: z.string().uuid(),
    sportId: z.number().int(),
    /** Métrica a la que pertenece la zona: 'hr', 'power', 'load_factor'… La define el catálogo. */
    metricCode: z.string().min(1),
    zoneNumber: z.number().int(),
    /**
     * Posición de la subzona DENTRO de su zona, 1-based (Z5). Opcional con default 1
     * a propósito: el payload actual del backend no lo trae y debe seguir parseando
     * como «esta zona tiene una sola subzona».
     */
    subzoneIndex: z.number().int().min(1).default(1),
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

/** Body del PUT de UNA zona — espejo de `UpdateIntensityZoneRequest` (record C#). */
export const UpdateIntensityZoneRequestSchema = z
  .object({
    zoneName: z.string().trim().min(1).max(80),
    zoneColorHex: z.string().regex(ZONE_COLOR_HEX_PATTERN),
    lowerValue: z.number().nullable(),
    upperValue: z.number().nullable(),
  })
  .strict();
export type UpdateIntensityZoneRequest = z.infer<typeof UpdateIntensityZoneRequestSchema>;

/**
 * Una fila del guardado en LOTE. Se direcciona por `zoneId` — el mismo identificador
 * que ya usa el PUT unitario — en vez de por (metricCode, zoneNumber, subzoneIndex):
 * un id opaco no se puede desincronizar de una renumeración a medio camino.
 */
export const BatchZoneRowSchema = z
  .object({
    zoneId: z.string().uuid(),
    zoneName: z.string().trim().min(1).max(80),
    zoneColorHex: z.string().regex(ZONE_COLOR_HEX_PATTERN),
    lowerValue: z.number().nullable(),
    upperValue: z.number().nullable(),
  })
  .strict();
export type BatchZoneRow = z.infer<typeof BatchZoneRowSchema>;

/**
 * Body del PUT en lote. `rows` puede tocar zonas de varias métricas a la vez: es
 * justo lo que hace el panel, que edita una tabla entera antes de guardar.
 */
export const SaveZonesBatchRequestSchema = z
  .object({ rows: z.array(BatchZoneRowSchema).min(1) })
  .strict();
export type SaveZonesBatchRequest = z.infer<typeof SaveZonesBatchRequestSchema>;

// ─── Reglas de dominio que el FE deriva (no viajan por el cable) ──────────────

const SUBZONE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/**
 * Letra de una subzona (Z6). `total` = cuántas subzonas tiene su zona.
 * Una sola subzona → sin letra. Más de 26 → se sigue numerando ('27') antes que
 * inventar 'AA': un entrenador con 27 subzonas tiene un problema peor que la letra.
 */
export function subzoneLetter(subzoneIndex: number, total: number): string {
  if (total <= 1) return '';
  return SUBZONE_LETTERS[subzoneIndex - 1] ?? String(subzoneIndex);
}

/** Etiqueta completa de la fila: «Z1» si es hija única, «Z1A»/«Z1B» si comparte zona. */
export function subzoneLabel(zoneNumber: number, subzoneIndex: number, total: number): string {
  return `Z${zoneNumber}${subzoneLetter(subzoneIndex, total)}`;
}

// ─── Transporte ──────────────────────────────────────────────────────────────

function zonesPath(sportProfileId: string): string {
  return `users/me/sports/${encodeURIComponent(sportProfileId)}/zones`;
}

function groupsPath(sportProfileId: string, zoneNumber?: number): string {
  const base = `${zonesPath(sportProfileId)}/groups`;
  return zoneNumber === undefined ? base : `${base}/${zoneNumber}`;
}

/** Todos los verbos devuelven el set completo: un solo parseo para todos (Z1). */
async function parseZones(response: unknown): Promise<UserIntensityZone[]> {
  return UserIntensityZoneListSchema.parse(response);
}

/** GET — zonas del deporte, ordenadas por (metricCode, zoneNumber, subzoneIndex). */
export async function getSportZones(sportProfileId: string): Promise<UserIntensityZone[]> {
  try {
    return await parseZones(await apiClient.get(zonesPath(sportProfileId)).json());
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
 * Se conserva porque es el único verbo que el backend REAL implementa hoy: es la
 * ruta de degradación si el lote todavía no está desplegado.
 */
export async function updateSportZone({
  sportProfileId,
  zoneId,
  body,
}: UpdateSportZoneInput): Promise<UserIntensityZone[]> {
  const parsed = UpdateIntensityZoneRequestSchema.parse(body);
  try {
    return await parseZones(
      await apiClient
        .put(`${zonesPath(sportProfileId)}/${encodeURIComponent(zoneId)}`, { json: parsed })
        .json(),
    );
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export interface SaveZonesBatchInput {
  sportProfileId: string;
  body: SaveZonesBatchRequest;
}

/**
 * PUT en LOTE sobre la colección. Es el guardado del panel: una tabla de 6 zonas ×
 * 4 métricas son 24 filas, y 24 PUT secuenciales (lo que hacía la versión anterior)
 * es medio minuto de rueda girando y un estado a medias si el quinto falla.
 * Semántica exigida: TODO o NADA. Ver ZONES_BACKEND_ALIGNMENT.md §3.2.
 */
export async function saveZonesBatch({
  sportProfileId,
  body,
}: SaveZonesBatchInput): Promise<UserIntensityZone[]> {
  const parsed = SaveZonesBatchRequestSchema.parse(body);
  try {
    return await parseZones(
      await apiClient.put(zonesPath(sportProfileId), { json: parsed }).json(),
    );
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

/**
 * POST — alta de ZONA. Sin body: el diseño no pide formulario, así que el servidor
 * es quien decide el número nuevo (max + 1), el nombre y el color por defecto, y
 * crea UNA subzona con una fila por cada métrica ya presente en el deporte, con
 * ambos límites a null. Todo lo demás lo edita el usuario en la tabla.
 */
export async function createSportZoneGroup(sportProfileId: string): Promise<UserIntensityZone[]> {
  try {
    return await parseZones(await apiClient.post(groupsPath(sportProfileId)).json());
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export interface ZoneGroupInput {
  sportProfileId: string;
  zoneNumber: number;
}

/**
 * DELETE — baja de ZONA entera (todas sus subzonas, en todas las métricas).
 * Es lo que dispara la papelera cuando la zona tiene UNA sola subzona: borrar esa
 * fila y dejar una zona huérfana sin filas sería un estado que nadie sabe pintar.
 */
export async function deleteSportZoneGroup({
  sportProfileId,
  zoneNumber,
}: ZoneGroupInput): Promise<UserIntensityZone[]> {
  try {
    return await parseZones(await apiClient.delete(groupsPath(sportProfileId, zoneNumber)).json());
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

/**
 * POST — alta de SUBZONA dentro de una zona. Sin body, misma razón que el alta de
 * zona: el servidor asigna `subzoneIndex = max + 1` y clona nombre y color de la
 * zona. La letra NO viaja: se deriva de la posición (Z6).
 */
export async function createSportSubzone({
  sportProfileId,
  zoneNumber,
}: ZoneGroupInput): Promise<UserIntensityZone[]> {
  try {
    return await parseZones(
      await apiClient.post(`${groupsPath(sportProfileId, zoneNumber)}/subzones`).json(),
    );
  } catch (error) {
    throw await normalizeApiError(error);
  }
}

export interface SubzoneInput extends ZoneGroupInput {
  subzoneIndex: number;
}

/**
 * DELETE — baja de SUBZONA. El servidor COMPACTA los índices restantes (2,3 → 1,2)
 * para que las letras sigan siendo consecutivas sin que el cliente renumere nada.
 */
export async function deleteSportSubzone({
  sportProfileId,
  zoneNumber,
  subzoneIndex,
}: SubzoneInput): Promise<UserIntensityZone[]> {
  try {
    return await parseZones(
      await apiClient
        .delete(`${groupsPath(sportProfileId, zoneNumber)}/subzones/${subzoneIndex}`)
        .json(),
    );
  } catch (error) {
    throw await normalizeApiError(error);
  }
}
