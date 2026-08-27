// MSW handler — GET home/dashboard.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ HACÍA FALTA, Y POR QUÉ NADIE LO ECHÓ EN FALTA
//
// No existía. `grep home lib/api/mocks/browser.ts` no devolvía nada, y
// `features/home/api/mocks/dashboard.mock.ts` es literalmente
// `export const mockDashboardResponse = {}` — un hueco con forma de mock que no sirve
// nadie. Consecuencia: con los mocks puestos, `/es/home` **no carga**. Cae entera al
// estado de error con «No se ha podido cargar el inicio», que es lo que me encontré al
// intentar ver los estados vacíos.
//
// Nadie lo notó porque en beta el módulo `home` va contra el backend real, así que el
// agujero solo muerde en desarrollo local — justo donde se diseñan las pantallas.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ DEVUELVE, Y POR QUÉ ESE Y NO OTRO
//
// El estado de UN USUARIO RECIÉN REGISTRADO: sin sesiones, sin carga, sin temporada, sin
// dispositivos y sin feed. Es el estado más difícil de conseguir a mano —hay que crearse
// una cuenta nueva cada vez— y es exactamente el que más cuesta diseñar bien, porque es lo
// primero que ve alguien que acaba de llegar.
//
// Todos los campos del DTO generado son `.nullish()` (`lib/api/generated/app-api/home/
// home.zod.ts:9`), así que un objeto casi vacío es una respuesta válida y no una excusa.
//
// Para trabajar sobre el home LLENO, cambia `VACIO` por `false` aquí abajo.

import { getApiBaseUrl } from '@/lib/api/base-url';
import { http, HttpResponse } from 'msw';

const API = getApiBaseUrl();

/** `true` = usuario del primer día · `false` = usuario con datos. */
const VACIO = true;

/** Lo que el backend manda a alguien que acaba de registrarse: casi nada. */
const PRIMER_DIA = {
  referenceDate: new Date().toISOString().slice(0, 10),
  activeSeason: null,
  coach: null,
  devices: [],
  achievements: [],
  challenges: [],
  objectives: [],
  feed: [],
  messages: [],
  todaySession: null,
  todaySchedule: [],
  week: null,
  trainingLoad: null,
};

/**
 * Un usuario con algo de recorrido. Los dos proveedores son los ÚNICOS que declara
 * `ProviderCatalog.cs`; inventar aquí una báscula o una banda de pulso sería mockear un
 * dato que el backend no puede emitir, y el mock dejaría de servir para diseñar.
 */
const CON_DATOS = {
  ...PRIMER_DIA,
  devices: [
    { provider: 'garmin', connected: true, lastSyncAtUtc: new Date().toISOString() },
    { provider: 'strava', connected: false, lastSyncAtUtc: null },
  ],
};

export const homeDashboardHandlers = [
  http.get(`${API}/home/dashboard`, () => HttpResponse.json(VACIO ? PRIMER_DIA : CON_DATOS)),
];
