/**
 * Logger de errores production-safe (M1, TV-674, audit 2026-05-21).
 *
 * ⚠️ SEGURIDAD: en producción NO se vuelca el objeto `err` completo a la consola del
 * navegador. Un error de red suele arrastrar el payload del backend (emails, IDs
 * internos, claims) y cualquiera con la pestaña abierta —o un session-replay/tracker
 * si se añade— lo capturaría. En prod solo se emite `scope + code + message` saneados;
 * en desarrollo se mantiene el detalle completo para depurar.
 *
 * Punto de extensión: cuando exista un adapter de error-tracking (analytics), enganchar
 * el envío del evento saneado aquí en la rama de producción.
 */
export function logError(scope: string, err: unknown): void {
  if (process.env.NODE_ENV !== 'production') {
    console.error(`[${scope}]`, err);
    return;
  }

  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code: unknown }).code)
      : undefined;
  const message = err instanceof Error ? err.message : 'error desconocido';

  console.error(`[${scope}] ${code ? `${code}: ` : ''}${message}`);
}
