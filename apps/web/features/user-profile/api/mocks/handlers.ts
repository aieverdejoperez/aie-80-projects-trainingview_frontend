// MSW handlers — user-profile.
//
// Cubre:
//   · PUT /users/me/profile                                    (update-profile.contract)
//   · GET /users/me/sports/{sportProfileId}/zones              (zones.contract)
//   · PUT /users/me/sports/{sportProfileId}/zones/{zoneId}
//
// El backend real expone PUT (no PATCH) — ver frontend/CLAUDE.md §8.
//
// Los handlers de zonas replican el comportamiento REAL leído en el C#
// (UserProfileRepository.UpdateZoneAsync + UpdateZone + OperationResultExtensions),
// no una versión amable:
//   · el PUT devuelve la LISTA COMPLETA de zonas del deporte, no la zona editada;
//   · guarda el hex en MAYÚSCULAS y marca `source: 'user'`;
//   · nombre vacío / hex que no mide 7 caracteres / zona inexistente → 400
//     `{ errorCode: 'zone_not_found', errorMessage: 'La zona no existe.' }` — sí: el
//     repositorio devuelve `null` en los tres casos y el use case los colapsa en el
//     mismo error. El mock miente igual que el backend, a propósito;
//   · perfil deportivo desconocido → 400 `sport_profile_not_found`.
// El estado es en memoria y vive lo que viva el worker: guardar y volver a leer
// devuelve el valor guardado, que es justo lo que la pantalla afirma al usuario.
//
// GET /users/me/profile NO se mockea aquí: ya lo sirve `accountHandlers`, que se
// registra antes en `lib/api/mocks/{browser,server}.ts` y ganaría de todas formas.
// Su fixture declara el sportProfileId 22222222-…-222222222222, que es la clave del
// fixture de zonas de este archivo.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

import sportZonesFx from './fixtures/sport-zones.json';

const API = getApiBaseUrl();

interface MockZone {
  zoneId: string;
  sportId: number;
  metricCode: string;
  zoneNumber: number;
  zoneName: string;
  zoneColorHex: string;
  lowerValue: number | null;
  upperValue: number | null;
  source: string;
}

const zonesState: Record<string, MockZone[]> = JSON.parse(JSON.stringify(sportZonesFx));

/** Mismo orden que `GetZonesCoreAsync`: OrderBy(metricCode).ThenBy(zoneNumber). */
function sortedZones(sportProfileId: string): MockZone[] {
  return [...(zonesState[sportProfileId] ?? [])].sort(
    (a, b) => a.metricCode.localeCompare(b.metricCode) || a.zoneNumber - b.zoneNumber,
  );
}

function badRequest(errorCode: string, errorMessage: string) {
  return HttpResponse.json({ errorCode, errorMessage }, { status: 400 });
}

const zoneNotFound = () => badRequest('zone_not_found', 'La zona no existe.');

function toNullableNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

export const userProfileHandlers = [
  // PUT /users/me/profile → 200. La fn del contrato devuelve void; basta un 200 JSON.
  http.put(`${API}/users/me/profile`, () => HttpResponse.json({ ok: true })),

  // GET /users/me/sports/:sportProfileId/zones → UserIntensityZoneView[]
  http.get(`${API}/users/me/sports/:sportProfileId/zones`, ({ params }) => {
    const sportProfileId = String(params.sportProfileId);
    if (!zonesState[sportProfileId]) {
      return badRequest('sport_profile_not_found', 'El deporte no existe.');
    }
    return HttpResponse.json(sortedZones(sportProfileId));
  }),

  // PUT /users/me/sports/:sportProfileId/zones/:zoneId → set COMPLETO ya persistido
  http.put(`${API}/users/me/sports/:sportProfileId/zones/:zoneId`, async ({ params, request }) => {
    const sportProfileId = String(params.sportProfileId);
    const zoneId = String(params.zoneId);
    const zones = zonesState[sportProfileId];
    if (!zones) {
      return badRequest('sport_profile_not_found', 'El deporte no existe.');
    }

    const body = (await request.json().catch(() => null)) as Partial<MockZone> | null;
    const zoneName = typeof body?.zoneName === 'string' ? body.zoneName.trim() : '';
    const zoneColorHex = typeof body?.zoneColorHex === 'string' ? body.zoneColorHex : '';
    if (zoneName.length === 0) return zoneNotFound();
    if (zoneColorHex.length !== 7 || !zoneColorHex.startsWith('#')) return zoneNotFound();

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
