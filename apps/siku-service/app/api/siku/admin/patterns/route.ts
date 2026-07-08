// GET /api/siku/admin/patterns?status — estado del pattern cache F3: patrones (sin
// blocks — el IR completo no aporta al panel), hit-rate semanal y los umbrales D4
// vigentes (getPatternCacheConfig lee las envs efectivas).

import { getPatternCacheConfig } from '../../_lib/pattern-cache';
import { getHitRateWeekly, listPatterns } from '../_lib/admin-queries';
import { adminGuard, jsonError } from '../_lib/guard';
import { PatternsParamsSchema, parseSearchParams } from '../_lib/params';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  const params = parseSearchParams(PatternsParamsSchema, new URL(request.url).searchParams);
  if (!params.ok) return jsonError(params.message, 400);

  try {
    const [patterns, hitRateWeekly] = await Promise.all([
      listPatterns(guard.pool, params.data.status),
      getHitRateWeekly(guard.pool),
    ]);
    return Response.json({
      patterns,
      hit_rate_weekly: hitRateWeekly,
      config: getPatternCacheConfig(),
    });
  } catch (err) {
    console.error('[siku] admin/patterns falló:', err instanceof Error ? err.message : err);
    return jsonError('Error leyendo el pattern cache', 503);
  }
}
