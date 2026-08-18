// Ajustes operables en runtime desde el panel admin (siku_admin_settings, migración
// 008). Primer ajuste real: el KILL SWITCH global — apagar la generación de SIKU
// (/stream, /daily y los tools LLM del MCP) sin redeploy ni tocar envs de Railway.
//
// Contratos (mismas doctrinas que token-budget.ts):
// - FAIL-OPEN: sin BD o con la query fallando, el switch se considera OFF — un fallo
//   del panel de administración jamás apaga el producto (§11.1). Apagar de verdad
//   siempre puede hacerse por env/Railway si la BD está caída.
// - Caché en memoria con TTL corto: el switch se consulta en cada request de los
//   endpoints calientes; una query por request sería pagar latencia de BD para un
//   valor que cambia una vez al mes. TTL ~10s = el corte tarda ≤10s en propagar por
//   réplica, aceptable para un botón de emergencia humano.
// - setKillSwitch invalida la caché local al instante (la réplica que ejecuta el
//   cambio lo ve inmediatamente; las demás, al expirar su TTL).

import { getPool } from "./db";

/** Subconjunto estructural de pg.Pool (mismo patrón inyectable que BudgetDb). */
export interface SettingsDb {
	query(
		queryText: string,
		values?: unknown[],
	): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

const KILL_SWITCH_KEY = "kill_switch";
const AGENT_CONFIG_KEY = "agent_config";
const CACHE_TTL_MS = 10_000;

interface KillSwitchCache {
	value: boolean;
	expiresAt: number;
}

let cache: KillSwitchCache | null = null;
let agentConfigCache: AgentConfigCache | null = null;

/** Solo para tests: fuerza la relectura en la próxima consulta. */
export function __resetKillSwitchCacheForTests(): void {
	cache = null;
	agentConfigCache = null;
}

export interface KillSwitchState {
	on: boolean;
	updatedAt: string | null;
	updatedReason: string | null;
}

/**
 * ¿Está SIKU apagado por administración? Camino caliente (stream/daily/mcp): caché en
 * memoria de CACHE_TTL_MS; fail-open ante cualquier problema (sin BD → false).
 */
export async function isKillSwitchOn(
	pool: SettingsDb | null = getPool(),
): Promise<boolean> {
	if (!pool) return false;
	const now = Date.now();
	if (cache && cache.expiresAt > now) return cache.value;

	try {
		const result = await pool.query(
			"SELECT value FROM siku_admin_settings WHERE key = $1",
			[KILL_SWITCH_KEY],
		);
		const raw = result.rows[0]?.value;
		const value =
			typeof raw === "object" &&
			raw !== null &&
			(raw as { on?: unknown }).on === true;
		cache = { value, expiresAt: now + CACHE_TTL_MS };
		return value;
	} catch (err) {
		console.error(
			"[siku] isKillSwitchOn falló (fail-open — el panel jamás apaga el producto por error):",
			err instanceof Error ? err.message : err,
		);
		return false;
	}
}

/**
 * Estado completo del kill switch para el panel (sin caché — el panel quiere la
 * verdad de la BD, no un valor de hasta 10s de antigüedad). Propaga errores: el
 * route admin los mapea a 503.
 */
export async function readKillSwitch(
	pool: SettingsDb,
): Promise<KillSwitchState> {
	const result = await pool.query(
		"SELECT value, updated_at, updated_reason FROM siku_admin_settings WHERE key = $1",
		[KILL_SWITCH_KEY],
	);
	const row = result.rows[0];
	if (!row) return { on: false, updatedAt: null, updatedReason: null };
	const raw = row.value;
	return {
		on:
			typeof raw === "object" &&
			raw !== null &&
			(raw as { on?: unknown }).on === true,
		updatedAt: row.updated_at
			? new Date(String(row.updated_at)).toISOString()
			: null,
		updatedReason:
			typeof row.updated_reason === "string" ? row.updated_reason : null,
	};
}

/**
 * Enciende/apaga el kill switch (UPSERT) e invalida la caché local. Propaga errores
 * de BD (una mutación admin que falla debe verse, no fingirse aplicada).
 */
export async function setKillSwitch(
	pool: SettingsDb,
	on: boolean,
	reason: string,
): Promise<void> {
	await pool.query(
		`INSERT INTO siku_admin_settings (key, value, updated_at, updated_reason)
     VALUES ($1, $2, now(), $3)
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = now(), updated_reason = EXCLUDED.updated_reason`,
		[KILL_SWITCH_KEY, JSON.stringify({ on }), reason],
	);
	cache = { value: on, expiresAt: Date.now() + CACHE_TTL_MS };
}

// ─── Configuración del Agente ───────────────────────────────────────────────

/**
 * Proveedor de un slot de modelo del agente. Viaja SIEMPRE junto al nombre del modelo
 * (nunca un string de modelo suelto) — antes el proveedor se perdía y cualquier slot
 * caía siempre en Gemini sin importar qué se hubiera configurado (packages/siku/src/router.ts).
 */
export type AgentSlotProvider = "nvidia" | "gemini" | "openai-compatible";

export interface AgentModelSlot {
	model: string;
	provider: AgentSlotProvider;
}

export interface AgentConfigData {
	llm_primary: AgentModelSlot;
	llm_fallback_1: AgentModelSlot | null;
	llm_fallback_2: AgentModelSlot | null;
	llm_fallback_3: AgentModelSlot | null;
	priority: string;
	max_tokens_per_agent: number;
}

interface AgentConfigCache {
	value: AgentConfigData | null;
	expiresAt: number;
}

export interface AgentConfigState {
	config: AgentConfigData | null;
	updatedAt: string | null;
	updatedReason: string | null;
}

export async function isAgentConfigSet(
	pool: SettingsDb | null = getPool(),
): Promise<AgentConfigData | null> {
	if (!pool) return null;
	const now = Date.now();
	if (agentConfigCache && agentConfigCache.expiresAt > now)
		return agentConfigCache.value;

	try {
		const result = await pool.query(
			"SELECT value FROM siku_admin_settings WHERE key = $1",
			[AGENT_CONFIG_KEY],
		);
		const raw = result.rows[0]?.value;
		const value =
			typeof raw === "object" && raw !== null
				? (raw as unknown as AgentConfigData)
				: null;
		agentConfigCache = { value, expiresAt: now + CACHE_TTL_MS };
		return value;
	} catch (err) {
		console.error(
			"[siku] isAgentConfigSet falló:",
			err instanceof Error ? err.message : err,
		);
		return null;
	}
}

export async function readAgentConfig(
	pool: SettingsDb,
): Promise<AgentConfigState> {
	const result = await pool.query(
		"SELECT value, updated_at, updated_reason FROM siku_admin_settings WHERE key = $1",
		[AGENT_CONFIG_KEY],
	);
	const row = result.rows[0];
	if (!row) return { config: null, updatedAt: null, updatedReason: null };
	const raw = row.value;
	return {
		config:
			typeof raw === "object" && raw !== null
				? (raw as unknown as AgentConfigData)
				: null,
		updatedAt: row.updated_at
			? new Date(String(row.updated_at)).toISOString()
			: null,
		updatedReason:
			typeof row.updated_reason === "string" ? row.updated_reason : null,
	};
}

export async function setAgentConfig(
	pool: SettingsDb,
	config: AgentConfigData,
	reason: string,
): Promise<void> {
	await pool.query(
		`INSERT INTO siku_admin_settings (key, value, updated_at, updated_reason)
     VALUES ($1, $2, now(), $3)
     ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = now(), updated_reason = EXCLUDED.updated_reason`,
		[AGENT_CONFIG_KEY, JSON.stringify(config), reason],
	);
	agentConfigCache = { value: config, expiresAt: Date.now() + CACHE_TTL_MS };
}
