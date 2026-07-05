// Server-side handlers de los tools de LECTURA DE DATOS REALES (SIKU_LEARNING_SPEC.md §9
// — el gap nº1 de F2, cableado en su cambio dedicado): `athlete.get_profile`,
// `athlete.get_zones` y `calendar.get_upcoming` PROXIAN los endpoints reales del AppApi
// de Pedro reenviando el Bearer del usuario VERBATIM (regla dura §9: NUNCA lectura
// directa de su BD — el trust boundary de autorización es el propio AppApi).
//
// Endpoints verificados contra backend/src/Apps/AppApi/**/Endpoints (2026-07-03):
// - GET /api/v1/users/me/profile                       → UserProfileView (camelCase)
// - GET /api/v1/users/me/sports/{sportProfileId}/zones → UserIntensityZoneView[]
// - GET /api/v1/activities/calendar?fromUtc&toUtc      → CalendarEventHeader[]
//
// Formato de salida (§10.2): las respuestas se re-validan con Zod laxo-suficiente y se
// PODAN al shape mínimo que informa el razonamiento del modelo — nada de volcar el JSON
// crudo del backend al prompt. La poda es por CONSTRUCCIÓN: los schemas de abajo solo
// declaran los campos útiles y Zod descarta el resto (z.object strippea claves no
// declaradas), así que la PII (§12.1: nombre, apellidos, teléfono, avatar) jamás llega
// al modelo aunque el backend la devuelva. La fecha de nacimiento se reduce a `age`.
//
// Ejecución: los handlers son async (fetch con timeout corto, default 5s). Un fallo
// (timeout, 401, red, shape inesperado) lanza un Error con mensaje COMPACTO que el
// agentic loop convierte en tool_result is_error — el modelo sigue sin ese dato y el
// stream jamás se rompe. No es MalformedToolInputError: un backend caído no es señal
// de capacidad del tier y NO escala (Router v2 §6.1).

import { z } from 'zod';
import type { AthleteLoad } from '../schemas/athlete-load.schema';
import type {
  AthleteGetZonesInputParsed,
  CalendarGetUpcomingInputParsed,
} from '../schemas/tool-input.schema';

/**
 * Contexto de ejecución que el servicio inyecta en el loop (patrón provider/openModel
 * de §6.3: opciones de RunSikuLoopOptions). Sin él, los tools de datos NI SE REGISTRAN
 * en la surface — el modelo no los ve y el comportamiento actual queda intacto.
 */
export interface AppApiToolContext {
  /** Base del AppApi CON el prefijo /api/v1 (misma convención que NEXT_PUBLIC_API_BASE_URL). */
  baseUrl: string;
  /** Access token del usuario autenticado — se reenvía VERBATIM, sin tocar. */
  bearerToken: string;
  /** Timeout por llamada (ms). Default 5000 — corto a propósito: mejor sin dato que colgar el turno. */
  timeoutMs?: number;
  /** Inyectable en tests; default el fetch global de Node 18+. */
  fetchImpl?: typeof fetch;
}

const DEFAULT_TIMEOUT_MS = 5_000;

/** Tope de eventos de calendario devueltos al modelo (presupuesto de tokens §10.2). */
const MAX_CALENDAR_EVENTS = 25;

/**
 * GET autenticado al AppApi. Los mensajes de error son compactos y sin secretos:
 * nunca incluyen el bearer ni la URL absoluta (solo el path lógico del recurso).
 */
async function appApiGet(ctx: AppApiToolContext, path: string): Promise<unknown> {
  const fetchImpl = ctx.fetchImpl ?? fetch;
  const timeoutMs = ctx.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const url = `${ctx.baseUrl.replace(/\/+$/, '')}${path}`;

  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: {
        authorization: `Bearer ${ctx.bearerToken}`,
        accept: 'application/json',
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    throw new Error(
      isTimeout
        ? `AppApi no respondió en ${timeoutMs}ms (${path})`
        : `AppApi inaccesible (${path})`,
    );
  }

  if (!response.ok) {
    throw new Error(`AppApi devolvió ${response.status} (${path})`);
  }

  try {
    return await response.json();
  } catch {
    throw new Error(`AppApi devolvió un body no-JSON (${path})`);
  }
}

/** Elimina claves null/undefined del objeto — cada clave vacía son tokens tirados (§10.1). */
function compact<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, value]) => value !== null && value !== undefined),
  );
}

// ─── athlete.get_profile — GET /users/me/profile ─────────────────────────────

// Laxo-suficiente: solo lo que se consume. Campos PII (firstName, lastName, phone,
// avatarUrl) NO se declaran → Zod los descarta y nunca entran al output del tool.
const ProfileResponseSchema = z.object({
  birthDate: z.string().nullish(),
  timeZone: z.string().nullish(),
  sports: z
    .array(
      z.object({
        sportProfileId: z.string(),
        sportCode: z.string(),
        isPrimary: z.boolean(),
        level: z.string().nullish(),
        weeklySessionsTarget: z.number().nullish(),
        preferredSessionDurationMin: z.number().nullish(),
        primaryGoal: z.string().nullish(),
        experienceYears: z.number().nullish(),
      }),
    )
    .default([]),
});

/** Edad en años a partir del `birthDate` (yyyy-MM-dd) del backend — la fecha exacta no viaja al prompt. */
export function ageFromBirthDate(birthDate: string, now: Date): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(birthDate);
  if (!match) return null;
  const [, year, month, day] = match;
  let age = now.getUTCFullYear() - Number(year);
  const birthdayThisYear = Date.UTC(now.getUTCFullYear(), Number(month) - 1, Number(day));
  if (now.getTime() < birthdayThisYear) age--;
  return age >= 0 && age < 130 ? age : null;
}

export async function handleAthleteGetProfile(
  ctx: AppApiToolContext,
  now: Date = new Date(),
): Promise<Record<string, unknown>> {
  const raw = await appApiGet(ctx, '/users/me/profile');
  const parsed = ProfileResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('AppApi devolvió un perfil con shape inesperado (/users/me/profile)');
  }
  const profile = parsed.data;
  return compact({
    age: profile.birthDate ? ageFromBirthDate(profile.birthDate, now) : null,
    time_zone: profile.timeZone ?? null,
    sports: profile.sports.map((sport) =>
      compact({
        // Clave para athlete.get_zones — el modelo la copia tal cual.
        sport_profile_id: sport.sportProfileId,
        sport: sport.sportCode,
        main: sport.isPrimary,
        level: sport.level,
        weekly_sessions_target: sport.weeklySessionsTarget,
        preferred_session_duration_min: sport.preferredSessionDurationMin,
        goal: sport.primaryGoal,
        experience_years: sport.experienceYears,
      }),
    ),
  });
}

// ─── athlete.get_zones — GET /users/me/sports/{sportProfileId}/zones ─────────

// zoneId / sportId / zoneColorHex son dato de UI/BD — no informan al modelo, fuera.
const ZonesResponseSchema = z.array(
  z.object({
    metricCode: z.string(),
    zoneNumber: z.number(),
    zoneName: z.string(),
    lowerValue: z.number().nullish(),
    upperValue: z.number().nullish(),
  }),
);

export async function handleAthleteGetZones(
  ctx: AppApiToolContext,
  input: AthleteGetZonesInputParsed,
): Promise<Record<string, unknown>> {
  const path = `/users/me/sports/${encodeURIComponent(input.sport_profile_id)}/zones`;
  const raw = await appApiGet(ctx, path);
  const parsed = ZonesResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('AppApi devolvió zonas con shape inesperado (/users/me/sports/.../zones)');
  }
  return {
    sport_profile_id: input.sport_profile_id,
    zones: parsed.data.map((zone) =>
      compact({
        n: zone.zoneNumber,
        name: zone.zoneName,
        metric: zone.metricCode,
        lower: zone.lowerValue,
        upper: zone.upperValue,
      }),
    ),
  };
}

// ─── calendar.get_upcoming — GET /activities/calendar?fromUtc&toUtc ──────────

// eventId / userId / sourceModule fuera: identidad y plumbing interno, cero valor
// para razonar sobre la agenda del atleta.
const CalendarResponseSchema = z.array(
  z.object({
    eventType: z.string(),
    title: z.string(),
    startAtUtc: z.string(),
    endAtUtc: z.string(),
    subtitle: z.string().nullish(),
  }),
);

/** ISO recortado al minuto (los segundos/ms de un evento de calendario son ruido en tokens). */
function isoMinutes(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : `${date.toISOString().slice(0, 16)}Z`;
}

export async function handleCalendarGetUpcoming(
  ctx: AppApiToolContext,
  input: CalendarGetUpcomingInputParsed,
  now: Date = new Date(),
): Promise<Record<string, unknown>> {
  const days = input.days ?? 7;
  const fromUtc = now.toISOString();
  const toUtc = new Date(now.getTime() + days * 86_400_000).toISOString();
  const search = new URLSearchParams({ fromUtc, toUtc });
  const raw = await appApiGet(ctx, `/activities/calendar?${search.toString()}`);
  const parsed = CalendarResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error('AppApi devolvió un calendario con shape inesperado (/activities/calendar)');
  }
  const events = parsed.data.slice(0, MAX_CALENDAR_EVENTS).map((event) => {
    const durationMin = Math.round(
      (new Date(event.endAtUtc).getTime() - new Date(event.startAtUtc).getTime()) / 60_000,
    );
    return compact({
      title: event.title,
      type: event.eventType,
      start: isoMinutes(event.startAtUtc),
      duration_min: Number.isFinite(durationMin) ? durationMin : null,
      subtitle: event.subtitle,
    });
  });
  return compact({
    from: isoMinutes(fromUtc),
    to: isoMinutes(toUtc),
    count: parsed.data.length,
    truncated: parsed.data.length > MAX_CALENDAR_EVENTS ? true : null,
    events,
  });
}

// ─── athlete.get_load — carga PROPIA de SIKU (athlete_load, ingesta §9) ──────
//
// A diferencia de los tres tools de arriba, NO proxya el AppApi de Pedro: lee la carga
// que el cliente empujó al Postgres propio de SIKU (dominio de SIKU, excepción v1.3).
// Por eso su contexto de ejecución es un LECTOR inyectado (no un baseUrl+bearer): el
// servicio lo construye con getLatestAthleteLoad; packages/siku sigue sin tocar pg.

/** Lector de la carga real del atleta autenticado (inyectado por el servicio). */
export type AthleteLoadReader = () => Promise<AthleteLoad | null>;

export interface SikuDataToolContext {
  getLoad: AthleteLoadReader;
}

/**
 * Devuelve la carga real (forma/fatiga/TSB/volumen 7d/última sesión) podada, o un
 * marcador honesto de "sin datos" si no hay ingesta — nunca lanza por ausencia de dato
 * (misma filosofía que el "sin datos de carga recientes" de S2).
 */
export async function handleAthleteGetLoad(
  ctx: SikuDataToolContext,
): Promise<Record<string, unknown>> {
  const load = await ctx.getLoad();
  if (!load) {
    return { available: false, note: 'sin datos de carga recientes para este atleta' };
  }
  return compact({
    tsb: load.tsb,
    ctl: load.ctl,
    atl: load.atl,
    ramp_rate: load.ramp_rate,
    sessions_7d: load.sessions_7d,
    tss_7d: load.tss_7d,
    last_session: load.last_session,
  });
}
