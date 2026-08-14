// Presupuesto diario de tokens por usuario (SIKU_SPEC.md §11 / LEARNING_SPEC F5):
// tope de output tokens LLM por usuario y día UTC, leído del usage_ledger que F1 ya
// escribe en cada turno. Hasta ahora el ledger se ESCRIBÍA pero nadie lo LEÍA — este
// módulo cierra ese círculo (auditoría 2026-07-03).
//
// Decisiones (mismas doctrinas que el resto de _lib):
// - El spec §11 hablaba de "counter stored in Redis"; Redis no existe en la infra
//   (OQ-SIKU-03) — la fuente es el usage_ledger en el Postgres propio, que además es
//   multi-réplica por construcción.
// - Se cuenta TODO output de LLM (T1 incluido): LLM10 pide acotar consumo, no solo el
//   caro. Los turnos servidos de caché ('pattern-cache', cache_hits) NO cuentan: son
//   gratis y deben seguir sirviéndose aunque el presupuesto esté agotado.
// - Sin SIKU_DATABASE_URL o con la query fallando → allowed (sin BD no hay límite que
//   aplicar; el chequeo jamás tumba el servicio — patrón §11.1).
// - Kill switch/ajuste por env: SIKU_DAILY_TOKEN_BUDGET (default 500000; 0 u 'off'
//   desactiva el límite).
//
// [Circuit breaker de coste GLOBAL, 2026-07-05] El tope per-usuario acota el abuso de
// UN usuario, pero N usuarios × 500K/día podrían reventar la factura de Anthropic sin
// freno. checkGlobalTokenBudget añade un tope GLOBAL de output tokens/día (todos los
// usuarios) leído del mismo ledger — la red de seguridad para encender la key sin
// miedo. Default OFF: el valor correcto es una decisión de negocio (cuánto/día estás
// dispuesto a gastar), no algo que se pueda hardcodear — SIKU_GLOBAL_DAILY_TOKEN_BUDGET
// debe fijarse como parte del checklist de "encender la ANTHROPIC_API_KEY".

import { getPool } from './db';

/** Subconjunto estructural de pg.Pool que usa esta capa (mismo patrón que PatternDb). */
export interface BudgetDb {
  query(
    queryText: string,
    values?: unknown[],
  ): Promise<{ rows: Array<Record<string, unknown>>; rowCount: number | null }>;
}

export const DAILY_TOKEN_BUDGET_DEFAULT = 500_000;

/** Modelo sintético de los turnos servidos de caché — excluido del presupuesto. */
const CACHE_MODEL = 'pattern-cache';

export interface TokenBudgetResult {
  allowed: boolean;
  /** Output tokens ya gastados hoy (solo se rellena cuando hubo lectura real). */
  spentOutputTokens?: number;
  /** Segundos hasta medianoche UTC — cuándo se resetea el presupuesto. */
  retryAfterSeconds?: number;
}

export function getDailyTokenBudget(): number {
  const raw = process.env.SIKU_DAILY_TOKEN_BUDGET;
  if (raw === undefined || raw === '') return DAILY_TOKEN_BUDGET_DEFAULT;
  if (raw === 'off') return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return DAILY_TOKEN_BUDGET_DEFAULT;
  return Math.floor(parsed);
}

/** Segundos hasta la próxima medianoche UTC (cuando usage_ledger.day avanza). */
export function secondsUntilMidnightUtc(now = new Date()): number {
  const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
  return Math.max(1, Math.ceil((next - now.getTime()) / 1000));
}

/**
 * ¿Puede este usuario pagar otra llamada LLM hoy? Se consulta ANTES de tocar el
 * proveedor (tras los cortocircuitos de caché, que son gratis). Fail-open ante
 * cualquier problema de BD: preferimos servir de más a tumbar el producto por el
 * contador (el rate-limit de requests sigue acotando el abuso).
 */
export async function checkDailyTokenBudget(
  userId: string,
  pool: BudgetDb | null = getPool(),
): Promise<TokenBudgetResult> {
  const budget = getDailyTokenBudget();
  if (budget === 0) return { allowed: true }; // límite desactivado por env
  if (!pool) return { allowed: true }; // sin BD no se cuenta nada — no hay límite aplicable

  try {
    const result = await pool.query(
      `SELECT COALESCE(SUM(output_tokens), 0)::bigint AS spent
         FROM usage_ledger
        WHERE user_id = $1 AND day = CURRENT_DATE AND model <> $2`,
      [userId, CACHE_MODEL],
    );
    const spent = Number(result.rows[0]?.spent ?? 0);
    if (spent < budget) return { allowed: true, spentOutputTokens: spent };
    return {
      allowed: false,
      spentOutputTokens: spent,
      retryAfterSeconds: secondsUntilMidnightUtc(),
    };
  } catch (err) {
    console.error(
      '[siku] checkDailyTokenBudget falló (fail-open — el presupuesto nunca tumba el servicio):',
      err instanceof Error ? err.message : err,
    );
    return { allowed: true };
  }
}

/**
 * Tope GLOBAL de output tokens/día (todos los usuarios). Default 0 = DESACTIVADO: a
 * diferencia del per-usuario, no hay valor sensato por defecto (depende del presupuesto
 * y del volumen esperado). Fijar SIKU_GLOBAL_DAILY_TOKEN_BUDGET al encender la key.
 */
export function getGlobalDailyTokenBudget(): number {
  const raw = process.env.SIKU_GLOBAL_DAILY_TOKEN_BUDGET;
  if (raw === undefined || raw === '' || raw === 'off') return 0;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.floor(parsed);
}

/**
 * Circuit breaker de coste GLOBAL: ¿ha gastado el SERVICIO (todos los usuarios) más
 * output tokens de los permitidos hoy? Se consulta tras el tope per-usuario y antes del
 * proveedor. Un corte aquí NO es culpa del usuario → el caller responde 503 (servicio
 * temporalmente no disponible), no 429. Fail-open ante cualquier problema de BD (mismo
 * criterio §11.1: el contador jamás tumba el servicio; el per-usuario + rate-limit
 * siguen acotando). Default OFF → allowed inmediato sin tocar BD.
 */
export async function checkGlobalTokenBudget(
  pool: BudgetDb | null = getPool(),
): Promise<TokenBudgetResult> {
  const budget = getGlobalDailyTokenBudget();
  if (budget === 0) return { allowed: true }; // desactivado por defecto
  if (!pool) return { allowed: true };

  try {
    const result = await pool.query(
      `SELECT COALESCE(SUM(output_tokens), 0)::bigint AS spent
         FROM usage_ledger
        WHERE day = CURRENT_DATE AND model <> $1`,
      [CACHE_MODEL],
    );
    const spent = Number(result.rows[0]?.spent ?? 0);
    if (spent < budget) return { allowed: true, spentOutputTokens: spent };
    return {
      allowed: false,
      spentOutputTokens: spent,
      retryAfterSeconds: secondsUntilMidnightUtc(),
    };
  } catch (err) {
    console.error(
      '[siku] checkGlobalTokenBudget falló (fail-open — el breaker nunca tumba el servicio):',
      err instanceof Error ? err.message : err,
    );
    return { allowed: true };
  }
}
