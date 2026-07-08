// GET /api/siku/admin/turns?user_id&surface&days&limit&offset — listado paginado de
// turnos (metadatos SOLO — raw_request es PII y únicamente sale en el detalle).

import { listTurns } from '../_lib/admin-queries';
import { adminGuard, jsonError } from '../_lib/guard';
import { TurnsParamsSchema, parseSearchParams } from '../_lib/params';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  const params = parseSearchParams(TurnsParamsSchema, new URL(request.url).searchParams);
  if (!params.ok) return jsonError(params.message, 400);

  try {
    const { total, items } = await listTurns(guard.pool, {
      userId: params.data.user_id,
      surface: params.data.surface,
      days: params.data.days,
      limit: params.data.limit,
      offset: params.data.offset,
    });
    return Response.json({ total, items });
  } catch (err) {
    console.error('[siku] admin/turns falló:', err instanceof Error ? err.message : err);
    return jsonError('Error leyendo los turnos', 503);
  }
}
