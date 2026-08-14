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

import type { SikuSurface, Tier } from "./types";

export const ROUTING_POLICY_VERSION = 1;

// ─── Versionado activo por env (Nivel 1 — SIKU_LEARNING_SPEC.md §6.3) ──────────────
//
// v1 (default): comportamiento actual — todos los tiers resuelven a Anthropic.
// v2: idéntica asignación tarea→tier que v1; lo ÚNICO que añade es que T1 puede
// resolverse al modelo abierto OpenAI-compatible cuando las 3 envs de configuración
// están presentes (SIKU_OPEN_MODEL_BASE_URL + SIKU_OPEN_MODEL_ID + OPENAI_API_KEY —
// ver apps/siku-service/_lib/open-model.ts). Sin envs, v2 ≡ v1 en runtime.
// La versión activa se elige con `SIKU_ROUTING_POLICY` ('v2'/'2' → v2; resto → v1);
// el parseo vive aquí para que la semántica de la policy quede versionada en un solo
// sitio, pero la LECTURA de process.env es del servicio (packages/siku no lee env).

export type RoutingPolicyVersion = 1 | 2;

/** 'v2' | '2' → 2; cualquier otro valor (incluido undefined) → 1 (default seguro). */
export function parseRoutingPolicyVersion(
	raw: string | undefined | null,
): RoutingPolicyVersion {
	return raw === "v2" || raw === "2" ? 2 : 1;
}

/**
 * ¿La policy permite servir este tier con el modelo abierto? Solo v2 y solo T1 —
 * T2/T3 son los tiers de calidad/escalado y siguen siendo SIEMPRE Anthropic (el
 * escalado cross-provider de Router v2 depende de ello).
 */
export function allowsOpenModelForTier(
	version: RoutingPolicyVersion,
	tier: Tier,
): boolean {
	return version === 2 && tier === "T1";
}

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
	session_generator: { firstTurn: "T2", followUp: "T1" },
	plan_mutator: { firstTurn: "T2", followUp: "T1" },
	monitoring_reader: { firstTurn: "T1", followUp: "T1" },
	// S2 daily: siempre T1 (SIKU_SPEC.md §5) — el escalado §5 vive en daily-recommender.ts.
	daily_recommender: { firstTurn: "T1", followUp: "T1" },
};

/**
 * Tier inicial del turno según la política vigente. `messageCount` es la longitud del
 * historial recibido en POST /stream: 1 mensaje = primer turno del hilo.
 */
export function decideInitialTier(
	surface: SikuSurface,
	messageCount: number,
): Tier {
	const policy = POLICY[surface];
	return messageCount <= 1 ? (policy?.firstTurn ?? "T1") : (policy?.followUp ?? "T1");
}
