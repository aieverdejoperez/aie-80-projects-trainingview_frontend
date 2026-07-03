// Política de routing VERSIONADA (Router v2 — SIKU_LEARNING_SPEC.md §6.2).
//
// Los modelos por tier viven en router.ts y no se cuestionan aquí; lo que esta tabla
// gobierna es QUÉ TAREA VA A QUÉ TIER. Es una const revisada por humano en PR (con el
// reporte del eval harness §5.3 adjunto como evidencia) — NUNCA auto-tuning en runtime.
// Regla de decisión pactada: si T1 en `refine` sostiene pass-rate ≥ 95% y escalado
// < 5% → se queda; si no, `refine` sube a T2 y el ahorro se busca en el pattern cache
// (F3), no degradando calidad.
//
// Cambiar cualquier asignación exige subir ROUTING_POLICY_VERSION: la versión permite
// segmentar las métricas de producción (% escalated / % accepted por request_kind y
// tier — siku_turns + feedback_events) por política vigente al comparar.

import type { SikuSurface, Tier } from './types';

export const ROUTING_POLICY_VERSION = 1;

interface SurfacePolicy {
  /** Primer turno (generación fresca — el modelo construye la sesión desde cero). */
  firstTurn: Tier;
  /** Turnos siguientes (refine/Q&A — el contexto ya está construido, basta un tier barato). */
  followUp: Tier;
}

/**
 * v1: hereda la heurística vigente de S1 (SIKU_SPEC.md §5 — primera generación → T2,
 * refine → T1) y la extiende a las superficies S3/S4 con el mismo criterio conservador
 * hasta tener evidencia de evals/producción que justifique moverlas.
 */
const POLICY: Record<SikuSurface, SurfacePolicy> = {
  session_generator: { firstTurn: 'T2', followUp: 'T1' },
  plan_mutator: { firstTurn: 'T2', followUp: 'T1' },
  monitoring_reader: { firstTurn: 'T1', followUp: 'T1' },
};

/**
 * Tier inicial del turno según la política vigente. `messageCount` es la longitud del
 * historial recibido en POST /stream: 1 mensaje = primer turno del hilo.
 */
export function decideInitialTier(surface: SikuSurface, messageCount: number): Tier {
  const policy = POLICY[surface];
  return messageCount <= 1 ? policy.firstTurn : policy.followUp;
}
