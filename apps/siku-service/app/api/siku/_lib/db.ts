// Pool de Postgres propio de siku-service (SIKU_LEARNING_SPEC.md §2.4 — F1, amparado
// por la excepción de ownership del SIKU_SPEC v1.3).
//
// DEGRADACIÓN ELEGANTE OBLIGATORIA (patrón no-op de SIKU_SPEC.md §11.1): si
// `SIKU_DATABASE_URL` no está configurada (beta hoy, dev local sin pg), getPool()
// devuelve null y TODA la capa de persistencia (_lib/persistence.ts) se convierte en
// no-op con un log claro — nunca rompe el stream ni el endpoint de feedback.

// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { Pool } from 'pg';

let pool: Pool | null | undefined;
let warnedDisabled = false;

/** null = persistencia deshabilitada (env ausente) — los callers hacen no-op. */
export function getPool(): Pool | null {
  if (pool !== undefined) return pool;

  const url = process.env.SIKU_DATABASE_URL;
  if (!url) {
    pool = null;
    if (!warnedDisabled) {
      warnedDisabled = true;
      console.warn(
        '[siku] persistencia DESHABILITADA — SIKU_DATABASE_URL no está configurada. ' +
          'siku_turns/feedback_events/usage_ledger no se escriben (no-op, patrón §11.1 del SIKU_SPEC). ' +
          'El servicio funciona con normalidad sin ellas.',
      );
    }
    return pool;
  }

  pool = new Pool({
    connectionString: url,
    max: 5,
    // Un Postgres caído no debe encolar writes indefinidamente: timeouts cortos y el
    // catch de la capa persistence loggea y sigue.
    connectionTimeoutMillis: 5_000,
    idleTimeoutMillis: 30_000,
  });
  // Errores de clientes idle del pool (reinicio del PG, red) — sin este handler, Node
  // tumbaría el proceso por 'error' no manejado.
  pool.on('error', (err: any) => {
    console.error(
      '[siku] pg pool error (ignorado — persistencia best-effort):',
      err?.message ?? String(err),
    );
  });
  return pool;
}

/** Solo para tests: resetea el memo para poder simular env presente/ausente. */
export function __resetPoolForTests(): void {
  pool = undefined;
  warnedDisabled = false;
}
