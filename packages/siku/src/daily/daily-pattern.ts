// S2 comunitario sobre el pattern cache (SIKU_LEARNING_SPEC.md F5 — 2026-07-03).
//
// La "petición" de S2 no es texto del usuario (S2 es GET sin mensaje): es el snapshot
// podado del atleta. Para que una recomendación validada por la comunidad sirva a
// OTROS atletas, el snapshot se reduce a una FIRMA DISCRETA de buckets gruesos —
// atletas con la misma firma están en una situación de entrenamiento equivalente y
// pueden compartir recomendación. La firma es la `rawRequest` de la pattern_key §3.1
// (request_kind 'daily'); granularidad fina = menos hits, gruesa = recomendaciones
// menos pertinentes. v1 deliberadamente gruesa: deporte + nivel + objetivo + carga
// semanal objetivo + década de edad + volumen de calendario próximo.
//
// Cero PII (§12.1): la firma solo contiene buckets — nunca fechas de nacimiento,
// nombres ni títulos de eventos.

import type { DailyAthleteSnapshot } from './daily-recommender';

// Versión de la firma — cambiarla invalida naturalmente todos los patrones daily.
// dsig2 (2026-07-05): añade el bucket de carga real (tsb) ahora que S2 ve fatiga real
// (§9 ingesta). Es el salto clave del cache comunitario: agrupar atletas por su ESTADO
// DE FATIGA real, no solo por demografía/plan — dos nadadores intermedios idénticos con
// TSB -25 vs +15 necesitan consejos opuestos y ahora caen en firmas distintas.
const SIGNATURE_VERSION = 'dsig2';

/** Bucket normalizado de un valor de texto libre del perfil (level, goal). */
function textBucket(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) return 'unknown';
  return value.trim().toLowerCase().replace(/\s+/g, '-').slice(0, 40);
}

function weeklyTargetBucket(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'unknown';
  if (value <= 2) return '0-2';
  if (value <= 4) return '3-4';
  return '5+';
}

function ageBucket(value: unknown): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 'unknown';
  if (value < 20) return 'u20';
  if (value < 30) return '20s';
  if (value < 40) return '30s';
  if (value < 50) return '40s';
  return '50+';
}

function upcomingBucket(upcoming: Record<string, unknown> | null): string {
  const events = upcoming?.events;
  if (!Array.isArray(events)) return 'unknown';
  if (events.length === 0) return '0';
  if (events.length <= 3) return '1-3';
  return '4+';
}

/**
 * Bucket de forma/fatiga a partir del TSB real (dsig2). Cortes según el modelo PMC
 * habitual: TSB muy negativo = fatiga fuerte, positivo alto = descansado/de pico. Sin
 * carga real (tsb null) → 'unknown', y ahí el cache comunitario agrupa solo por
 * demografía/plan como antes (peor pero honesto).
 */
function tsbBucket(tsb: number | null | undefined): string {
  if (typeof tsb !== 'number' || !Number.isFinite(tsb)) return 'unknown';
  if (tsb < -20) return 'very_fatigued';
  if (tsb < -5) return 'fatigued';
  if (tsb <= 5) return 'neutral';
  if (tsb <= 20) return 'fresh';
  return 'very_fresh';
}

interface MainSportFields {
  sport: string;
  level: string;
  goal: string;
  weekly: string;
}

function mainSportFields(profile: Record<string, unknown> | null): MainSportFields {
  const sports = profile?.sports;
  const list = Array.isArray(sports) ? sports : [];
  const main =
    list.find((s) => (s as { main?: boolean }).main === true) ??
    (list[0] as Record<string, unknown> | undefined);
  const entry = (main ?? {}) as Record<string, unknown>;
  return {
    sport: textBucket(entry.sport),
    level: textBucket(entry.level),
    goal: textBucket(entry.goal),
    weekly: weeklyTargetBucket(entry.weekly_sessions_target),
  };
}

/** Deporte principal del snapshot ('unknown' si el proxy no trajo perfil). */
export function dailyMainSport(athlete: DailyAthleteSnapshot): string {
  return mainSportFields(athlete.profile).sport;
}

/**
 * Firma discreta y determinista del snapshot — la `rawRequest` de la pattern_key de
 * un turno daily y su `context_bucket` en siku_turns. Misma firma = situación de
 * entrenamiento equivalente = candidatos a compartir recomendación comunitaria.
 */
export function dailyContextSignature(athlete: DailyAthleteSnapshot): string {
  const { sport, level, goal, weekly } = mainSportFields(athlete.profile);
  const age = ageBucket(athlete.profile?.age);
  const upcoming = upcomingBucket(athlete.upcoming);
  const tsb = tsbBucket(athlete.load?.tsb);
  return `${SIGNATURE_VERSION}|sport:${sport}|level:${level}|goal:${goal}|weekly:${weekly}|age:${age}|upcoming:${upcoming}|tsb:${tsb}`;
}
