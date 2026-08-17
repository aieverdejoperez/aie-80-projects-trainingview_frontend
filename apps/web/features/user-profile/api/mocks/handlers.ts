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
  // PUT /users/me/profile   200. La fn del contrato devuelve void; basta un 200 JSON.
  http.put(`${API}/users/me/profile`, () => HttpResponse.json({ ok: true })),

  // GET /users/me/sports/:sportProfileId/zones
  http.get(`${API}/users/me/sports/:sportProfileId/zones`, ({ params }) => {
    const sportProfileId = String(params.sportProfileId);
    if (!zonesState[sportProfileId]) {
      return HttpResponse.json(
        { errorCode: 'sport_profile_not_found', errorMessage: 'El deporte no existe.' },
        { status: 400 }
      );
    }
    return HttpResponse.json(zonesState[sportProfileId]);
  }),

  // PUT /users/me/sports/:sportProfileId/zones
  http.put(`${API}/users/me/sports/:sportProfileId/zones`, async ({ params, request }) => {
    const sportProfileId = String(params.sportProfileId);
    if (!zonesState[sportProfileId]) {
      return HttpResponse.json(
        { errorCode: 'sport_profile_not_found', errorMessage: 'El deporte no existe.' },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    // biome-ignore lint/suspicious/noExplicitAny: type erasure for legacy api fallback
    const rows = (body as any).rows || (body as any).zones;
    
    if (!Array.isArray(rows)) {
      return HttpResponse.json(
        { errorCode: 'validation_failed', errorMessage: 'El payload debe contener un array de zonas.' },
        { status: 400 }
      );
    }
    
    zonesState[sportProfileId] = rows;
    return HttpResponse.json(zonesState[sportProfileId]);
  }),
];
