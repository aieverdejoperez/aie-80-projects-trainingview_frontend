// Emisor de la CARGA de entrenamiento del atleta hacia SIKU (SIKU_SPEC.md §9 /
// LEARNING_SPEC — ingesta propia). POST /api/siku/ingest/load del siku-service,
// fire-and-forget.
//
// Regla dura: SIKU no le pide NADA al backend de Pedro. Es el CLIENTE quien empuja el
// contexto de carga que el dashboard YA calcula (CTL/ATL/TSB) a POST /api/siku/ingest/
// load; SIKU lo persiste en su Postgres propio (athlete_load) y lo lee en /daily y en el
// tool athlete.get_load. Hoy los números salen del dashboard mockeado (FE-first); cuando
// el backend real compute estas métricas, se empujan números reales sin tocar SIKU.
//
// Vive en features/home (no en features/siku) porque el PRODUCTOR es el dashboard
// (regla B1: features/home no puede importar de features/siku) — mismo motivo por el que
// aquí viven siku-feedback.ts y el contrato siku-daily. El schema compartido
// @tv/siku/schemas SÍ se puede importar (no es features/siku). Es el espejo emisor de
// features/siku/api/*: se duplica deliberadamente en este bounded context.

import { getAccessToken } from '@/lib/auth/session';
import { env } from '@/lib/env';
import { type AthleteLoad, AthleteLoadIngestSchema } from '@tv/siku-contracts';
import type { HomeStat, HomeTrainingLoad } from './contracts/dashboard.contract';

// Mismo fallback que siku-daily.contract.ts (puerto dev 3300 del servicio).
const SIKU_SERVICE_URL = env.NEXT_PUBLIC_SIKU_SERVICE_URL || 'http://localhost:3300';

/**
 * Empuja el snapshot de carga actual del atleta a SIKU sin bloquear jamás al caller.
 * Valida con el mismo schema que exige el endpoint (AthleteLoadIngestSchema): un snapshot
 * completamente vacío (todo null) lo rechaza el refine y NO se envía — solo se emite carga
 * con señal real. Un error de red se traga con warning (dev) — la ingesta es best-effort.
 */
export function sendSikuLoad(load: AthleteLoad): void {
  const parsed = AthleteLoadIngestSchema.safeParse(load);
  if (!parsed.success) {
    console.warn(
      '[siku] carga del dashboard descartada — snapshot inválido/vacío:',
      parsed.error.issues,
    );
    return;
  }

  const token = getAccessToken();

  void fetch(`${SIKU_SERVICE_URL}/api/siku/ingest/load`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(parsed.data),
    // La carga sobrevive a una navegación inmediata (mismo efecto que sendBeacon pero con
    // header Authorization) — el dashboard puede desmontarse justo tras resolver.
    keepalive: true,
  }).catch((err) => {
    console.warn('[siku] carga no enviada (ignorado):', err);
  });
}

/** Último valor de una serie temporal (CTL/ATL); null si la serie viene vacía. */
function lastOf(series: number[]): number | null {
  return series.length > 0 ? (series[series.length - 1] ?? null) : null;
}

/**
 * Parsea el estado de forma del dashboard (TSB de display, p.ej. "+18", "-5") a número.
 * Quita el "+" y espacios; cadena vacía o no numérica → null (no se asume 0).
 */
function parseEstado(estado: string): number | null {
  const cleaned = estado.replace(/\+/g, '').replace(/\s/g, '');
  if (cleaned === '') return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

/** Primer entero de un valor de stat (p.ej. "4/6" → 4, "420" → 420); null si no hay dígitos. */
function parseStatInt(value: string | undefined): number | null {
  if (!value) return null;
  const match = value.replace(/[.\s]/g, '').match(/-?\d+/);
  if (!match) return null;
  const n = Number(match[0]);
  return Number.isFinite(n) ? n : null;
}

/**
 * Convierte lo que el dashboard YA tiene (HomeTrainingLoad + opcionalmente los stat cards)
 * al shape AthleteLoad que ingesta SIKU. Mapeo honesto — lo que el dashboard no expone
 * claramente se queda en null (SIKU prefiere "sin datos" a un número inventado):
 *
 *  - ctl/atl     = último punto de las series trainingLoad.ctl[] / atl[].
 *  - tsb         = trainingLoad.estado parseado ("+18" → 18); si no parsea, se deriva de
 *                  ctl − atl cuando ambos existen.
 *  - sessions_7d = stat 'sessions_week' ("4/6" → 4), proxy semanal si viene en stats.
 *  - tss_7d      = stat 'load_tss' ("420" → 420), proxy semanal si viene en stats.
 *  - ramp_rate   = null (el dashboard no expone el cambio semanal de CTL).
 *  - last_session = null (el dashboard no expone la última sesión COMPLETADA con su TSS).
 *
 * Cuando el backend real compute ramp_rate / last_session / rolling-7d exactos, se mapean
 * AQUÍ (un solo sitio) y SIKU recibe números reales sin cambiar nada más.
 */
export function deriveAthleteLoad(trainingLoad: HomeTrainingLoad, stats?: HomeStat[]): AthleteLoad {
  const ctl = lastOf(trainingLoad.ctl);
  const atl = lastOf(trainingLoad.atl);

  let tsb = parseEstado(trainingLoad.estado);
  if (tsb === null && ctl !== null && atl !== null) {
    tsb = ctl - atl;
  }

  const sessions_7d = parseStatInt(stats?.find((s) => s.key === 'sessions_week')?.value);
  const tss_7d = parseStatInt(stats?.find((s) => s.key === 'load_tss')?.value);

  return {
    tsb,
    ctl,
    atl,
    ramp_rate: null,
    sessions_7d,
    tss_7d,
    last_session: null,
  };
}
