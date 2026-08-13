// MSW handlers — user-profile.
//
// Cubre:
//   · PUT    /users/me/profile                                        (update-profile.contract)
//   · GET    /users/me/sports/{spid}/zones                            (zones.contract)
//   · PUT    /users/me/sports/{spid}/zones                            ← LOTE, frontend-first
//   · PUT    /users/me/sports/{spid}/zones/{zoneId}
//   · POST   /users/me/sports/{spid}/zones/groups                     ← alta zona, frontend-first
//   · DELETE /users/me/sports/{spid}/zones/groups/{zoneNumber}        ← baja zona, frontend-first
//   · POST   /users/me/sports/{spid}/zones/groups/{n}/subzones        ← alta subzona, frontend-first
//   · DELETE /users/me/sports/{spid}/zones/groups/{n}/subzones/{i}    ← baja subzona, frontend-first
//
// Doctrina: el mock NO es un devolvedor de JSON fijo, IMPLEMENTA LA SEMÁNTICA. Es la
// especificación ejecutable que backend tiene que reproducir, y su test
// (`zones.handlers.test.ts`) es el criterio de aceptación. Lo que aquí se implementa
// de verdad, no de mentira:
//   · el estado es MUTABLE y en memoria: guardar y releer devuelve lo guardado;
//   · el LOTE es TODO-O-NADA: si una fila no valida, no se escribe ninguna;
//   · el alta de zona crea una fila POR MÉTRICA existente (una zona a medias entre
//     métricas es un estado que la tabla no sabe pintar);
//   · la baja de subzona COMPACTA los índices restantes → las letras se recolocan
//     solas (Z6 del contrato) sin que el cliente renumere nada;
//   · la baja de zona NO renumera las zonas supervivientes: `zoneNumber` es la
//     identidad de la zona (su color, su significado), no su posición en la lista.
//     Borrar Z2 deja Z0, Z1, Z3, Z4, Z5. Con hueco. A propósito.
//
// Lo que se copia del backend REAL (leído en el C#), no de una versión amable:
//   · todos los verbos devuelven la LISTA COMPLETA de zonas del deporte;
//   · guarda el hex en MAYÚSCULAS y marca `source: 'user'`;
//   · nombre vacío / hex que no mide 7 caracteres / zona inexistente → 400
//     `{ errorCode: 'zone_not_found', errorMessage: 'La zona no existe.' }` — sí: el
//     repositorio devuelve `null` en los tres casos y el use case los colapsa en el
//     mismo error. El mock miente igual que el backend, a propósito;
//   · perfil deportivo desconocido → 400 `sport_profile_not_found`.
//
// GET /users/me/profile NO se mockea aquí: ya lo sirve `accountHandlers`, que se
// registra antes en `lib/api/mocks/{browser,server}.ts` y ganaría de todas formas.
// Su fixture declara el sportProfileId 22222222-…-222222222222, que es la clave del
// fixture de zonas de este archivo.
//
// 📘 Semántica completa y códigos de error: apps/web/docs/specs/ZONES_BACKEND_ALIGNMENT.md

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

import sportZonesFx from './fixtures/sport-zones.json';
// Nombre y color de estreno de una zona nueva. En un fixture, no aquí: son DATO de
// dominio y el guard B7 prohíbe —con razón— hexadecimales sueltos en TS.
import zoneDefaultsFx from './fixtures/zone-defaults.json';

const API = getApiBaseUrl();

interface MockZone {
  zoneId: string;
  sportId: number;
  metricCode: string;
  zoneNumber: number;
  subzoneIndex: number;
  zoneName: string;
  zoneColorHex: string;
  lowerValue: number | null;
  upperValue: number | null;
  source: string;
}

const zonesState: Record<string, MockZone[]> = JSON.parse(JSON.stringify(sportZonesFx));

/**
 * Techos declarados por el frontend (ver ZONES_BACKEND_ALIGNMENT.md §5). No son
 * caprichosos: la paleta `--color-zone-N` y las letras A-Z son finitas, y una tabla
 * sin tope acaba siendo un formulario de 200 filas que nadie puede leer.
 */
const MAX_ZONES = 12;
const MAX_SUBZONES_PER_ZONE = 6;

/** Orden canónico: OrderBy(metricCode).ThenBy(zoneNumber).ThenBy(subzoneIndex). */
function sortedZones(sportProfileId: string): MockZone[] {
  return [...(zonesState[sportProfileId] ?? [])].sort(
    (a, b) =>
      a.metricCode.localeCompare(b.metricCode) ||
      a.zoneNumber - b.zoneNumber ||
      a.subzoneIndex - b.subzoneIndex,
  );
}

function badRequest(errorCode: string, errorMessage: string) {
  return HttpResponse.json({ errorCode, errorMessage }, { status: 400 });
}

const zoneNotFound = () => badRequest('zone_not_found', 'La zona no existe.');
const profileNotFound = () => badRequest('sport_profile_not_found', 'El deporte no existe.');

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/** Métricas presentes en el deporte, en orden estable: define las filas de un alta. */
function metricsOf(zones: MockZone[]): string[] {
  return [...new Set(zones.map((zone) => zone.metricCode))].sort();
}

/** Id sintético estable dentro de la sesión del worker (el backend usará su UUID). */
let syntheticSeq = 0;
function nextZoneId(): string {
  syntheticSeq += 1;
  return `eeee${String(syntheticSeq).padStart(4, '0')}-0000-4000-8000-${String(syntheticSeq).padStart(12, '0')}`;
}

/** Valida nombre + hex igual que `UserProfileRepository.UpdateZoneAsync` (Z2). */
function invalidNameOrHex(zoneName: string, zoneColorHex: string): boolean {
  return zoneName.length === 0 || zoneColorHex.length !== 7 || !zoneColorHex.startsWith('#');
}

export const userProfileHandlers = [
  // PUT /users/me/profile → 200. La fn del contrato devuelve void; basta un 200 JSON.
  http.put(`${API}/users/me/profile`, () => HttpResponse.json({ ok: true })),

  // ── Alta de SUBZONA ──────────────────────────────────────────────────────
  // Se declara ANTES que el alta de zona: MSW resuelve por orden de registro y
  // `/zones/groups/:n/subzones` es más específica que `/zones/groups`.
  http.post(
    `${API}/users/me/sports/:sportProfileId/zones/groups/:zoneNumber/subzones`,
    ({ params }) => {
      const sportProfileId = String(params.sportProfileId);
      const zones = zonesState[sportProfileId];
      if (!zones) return profileNotFound();

      const zoneNumber = Number(params.zoneNumber);
      const siblings = zones.filter((zone) => zone.zoneNumber === zoneNumber);
      if (siblings.length === 0) {
        return badRequest('zone_group_not_found', 'La zona no existe.');
      }

      const used = new Set(siblings.map((zone) => zone.subzoneIndex));
      if (used.size >= MAX_SUBZONES_PER_ZONE) {
        return badRequest('subzone_limit_reached', 'Esta zona ya tiene el máximo de subzonas.');
      }

      const nextIndex = Math.max(...used) + 1;
      // Una fila por métrica: si la subzona existiera solo en pulso, la tabla
      // tendría una fila con huecos que nadie sabe interpretar.
      const template = siblings[0]!;
      for (const metricCode of metricsOf(zones)) {
        zones.push({
          zoneId: nextZoneId(),
          sportId: template.sportId,
          metricCode,
          zoneNumber,
          subzoneIndex: nextIndex,
          zoneName: template.zoneName,
          zoneColorHex: template.zoneColorHex,
          lowerValue: null,
          upperValue: null,
          source: 'user',
        });
      }
      return HttpResponse.json(sortedZones(sportProfileId));
    },
  ),

  // ── Baja de SUBZONA (con compactado de índices) ──────────────────────────
  http.delete(
    `${API}/users/me/sports/:sportProfileId/zones/groups/:zoneNumber/subzones/:subzoneIndex`,
    ({ params }) => {
      const sportProfileId = String(params.sportProfileId);
      const zones = zonesState[sportProfileId];
      if (!zones) return profileNotFound();

      const zoneNumber = Number(params.zoneNumber);
      const subzoneIndex = Number(params.subzoneIndex);
      const siblings = zones.filter((zone) => zone.zoneNumber === zoneNumber);
      if (siblings.length === 0) {
        return badRequest('zone_group_not_found', 'La zona no existe.');
      }
      if (!siblings.some((zone) => zone.subzoneIndex === subzoneIndex)) {
        return badRequest('subzone_not_found', 'La subzona no existe.');
      }
      const indices = new Set(siblings.map((zone) => zone.subzoneIndex));
      if (indices.size === 1) {
        // Una zona sin subzonas no es pintable. Quien quiera eso, que borre la zona.
        return badRequest(
          'subzone_last',
          'Es la única subzona de la zona: elimina la zona entera.',
        );
      }

      const kept = zones.filter(
        (zone) => !(zone.zoneNumber === zoneNumber && zone.subzoneIndex === subzoneIndex),
      );
      // Compactar: 1,3 → 1,2. Sin esto las letras saltarían (Z1A, Z1C).
      const remaining = [
        ...new Set(kept.filter((z) => z.zoneNumber === zoneNumber).map((z) => z.subzoneIndex)),
      ].sort((a, b) => a - b);
      for (const zone of kept) {
        if (zone.zoneNumber !== zoneNumber) continue;
        zone.subzoneIndex = remaining.indexOf(zone.subzoneIndex) + 1;
      }
      zonesState[sportProfileId] = kept;
      return HttpResponse.json(sortedZones(sportProfileId));
    },
  ),

  // ── Baja de ZONA entera ──────────────────────────────────────────────────
  http.delete(`${API}/users/me/sports/:sportProfileId/zones/groups/:zoneNumber`, ({ params }) => {
    const sportProfileId = String(params.sportProfileId);
    const zones = zonesState[sportProfileId];
    if (!zones) return profileNotFound();

    const zoneNumber = Number(params.zoneNumber);
    if (!zones.some((zone) => zone.zoneNumber === zoneNumber)) {
      return badRequest('zone_group_not_found', 'La zona no existe.');
    }
    // Sin renumerar las supervivientes: `zoneNumber` es identidad, no posición.
    zonesState[sportProfileId] = zones.filter((zone) => zone.zoneNumber !== zoneNumber);
    return HttpResponse.json(sortedZones(sportProfileId));
  }),

  // ── Alta de ZONA ─────────────────────────────────────────────────────────
  http.post(`${API}/users/me/sports/:sportProfileId/zones/groups`, ({ params }) => {
    const sportProfileId = String(params.sportProfileId);
    const zones = zonesState[sportProfileId];
    if (!zones) return profileNotFound();

    const zoneNumbers = new Set(zones.map((zone) => zone.zoneNumber));
    if (zoneNumbers.size >= MAX_ZONES) {
      return badRequest('zone_limit_reached', 'Has alcanzado el máximo de zonas.');
    }

    const nextNumber = zoneNumbers.size === 0 ? 1 : Math.max(...zoneNumbers) + 1;
    const sportId = zones[0]?.sportId ?? 0;
    // Sin métricas previas no hay columnas: el deporte estrena con las cuatro que
    // el diseño declara. Sin esto, la primera zona de un deporte vacío no tendría
    // ni una celda editable.
    const metrics = metricsOf(zones);
    for (const metricCode of metrics.length > 0 ? metrics : ['hr']) {
      zones.push({
        zoneId: nextZoneId(),
        sportId,
        metricCode,
        zoneNumber: nextNumber,
        subzoneIndex: 1,
        zoneName: `${zoneDefaultsFx.zoneNamePrefix} ${nextNumber}`,
        zoneColorHex: zoneDefaultsFx.zoneColorHex,
        lowerValue: null,
        upperValue: null,
        source: 'user',
      });
    }
    return HttpResponse.json(sortedZones(sportProfileId));
  }),

  // ── Guardado en LOTE (TODO-O-NADA) ───────────────────────────────────────
  http.put(`${API}/users/me/sports/:sportProfileId/zones`, async ({ params, request }) => {
    const sportProfileId = String(params.sportProfileId);
    const zones = zonesState[sportProfileId];
    if (!zones) return profileNotFound();

    const body = (await request.json().catch(() => null)) as {
      rows?: unknown[];
    } | null;
    const rows = Array.isArray(body?.rows) ? (body.rows as Partial<MockZone>[]) : null;
    if (!rows || rows.length === 0) {
      return badRequest('zones_batch_empty', 'No hay filas que guardar.');
    }

    // Primera pasada: VALIDAR TODO. Nada se escribe hasta que todo cuadra — un
    // guardado a medias deja al entrenador con zonas que se solapan sin saberlo.
    const pending: { zone: MockZone; row: Partial<MockZone> }[] = [];
    for (const row of rows) {
      const zoneName = typeof row.zoneName === 'string' ? row.zoneName.trim() : '';
      const zoneColorHex = typeof row.zoneColorHex === 'string' ? row.zoneColorHex : '';
      if (invalidNameOrHex(zoneName, zoneColorHex)) return zoneNotFound();
      const zone = zones.find((candidate) => candidate.zoneId === row.zoneId);
      if (!zone) return zoneNotFound();
      pending.push({ zone, row });
    }

    for (const { zone, row } of pending) {
      zone.zoneName = String(row.zoneName).trim();
      zone.zoneColorHex = String(row.zoneColorHex).toUpperCase();
      zone.lowerValue = toNullableNumber(row.lowerValue);
      zone.upperValue = toNullableNumber(row.upperValue);
      zone.source = 'user';
    }
    return HttpResponse.json(sortedZones(sportProfileId));
  }),

  // GET /users/me/sports/:sportProfileId/zones → UserIntensityZoneView[]
  http.get(`${API}/users/me/sports/:sportProfileId/zones`, ({ params }) => {
    const sportProfileId = String(params.sportProfileId);
    if (!zonesState[sportProfileId]) return profileNotFound();
    return HttpResponse.json(sortedZones(sportProfileId));
  }),

  // PUT /users/me/sports/:sportProfileId/zones/:zoneId → set COMPLETO ya persistido
  http.put(`${API}/users/me/sports/:sportProfileId/zones/:zoneId`, async ({ params, request }) => {
    const sportProfileId = String(params.sportProfileId);
    const zoneId = String(params.zoneId);
    const zones = zonesState[sportProfileId];
    if (!zones) return profileNotFound();

    const body = (await request.json().catch(() => null)) as Partial<MockZone> | null;
    const zoneName = typeof body?.zoneName === 'string' ? body.zoneName.trim() : '';
    const zoneColorHex = typeof body?.zoneColorHex === 'string' ? body.zoneColorHex : '';
    if (invalidNameOrHex(zoneName, zoneColorHex)) return zoneNotFound();

    const zone = zones.find((candidate) => candidate.zoneId === zoneId);
    if (!zone) return zoneNotFound();

    zone.zoneName = zoneName;
    zone.zoneColorHex = zoneColorHex.toUpperCase();
    zone.lowerValue = toNullableNumber(body?.lowerValue);
    zone.upperValue = toNullableNumber(body?.upperValue);
    zone.source = 'user';

    return HttpResponse.json(sortedZones(sportProfileId));
  }),
];
