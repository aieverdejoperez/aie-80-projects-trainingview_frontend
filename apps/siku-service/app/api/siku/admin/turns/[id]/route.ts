// GET /api/siku/admin/turns/[id] — detalle completo de un turno, incluido raw_request
// (texto libre del usuario — PII). Acceso bajo acción explícita del operador: el
// listado nunca lo incluye, y el back-office audita el acceso (emitAudit del panel).

import { getTurnDetail } from '../../_lib/admin-queries';
import { adminGuard, jsonError } from '../../_lib/guard';

export const runtime = 'nodejs';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  const { id } = await params;
  if (!UUID_REGEX.test(id)) return jsonError('id de turno inválido (UUID)', 400);

  try {
    const turn = await getTurnDetail(guard.pool, id);
    if (!turn) return jsonError('Turno no encontrado', 404);
    return Response.json(turn);
  } catch (err) {
    console.error('[siku] admin/turns/[id] falló:', err instanceof Error ? err.message : err);
    return jsonError('Error leyendo el turno', 503);
  }
}
