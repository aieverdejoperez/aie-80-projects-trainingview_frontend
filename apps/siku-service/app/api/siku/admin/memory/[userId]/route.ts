// DELETE /api/siku/admin/memory/[userId] — borrado RGPD ejecutado por un operador
// (p.ej. solicitud de supresión llegada por soporte). Reutiliza deleteAthleteMemory:
// borrado TOTAL de la fila; un fallo de BD responde 503, JAMÁS un falso "borrado".

import { deleteAthleteMemory } from '../../../_lib/athlete-memory';
import { adminGuard, jsonError } from '../../_lib/guard';

export const runtime = 'nodejs';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  const { userId } = await params;
  if (!UUID_REGEX.test(userId)) return jsonError('userId inválido (UUID)', 400);

  try {
    await deleteAthleteMemory(userId, guard.pool);
    return Response.json({ deleted: true });
  } catch (err) {
    console.error('[siku] admin/memory/[userId] falló:', err instanceof Error ? err.message : err);
    return jsonError('Error borrando la memoria (NO se ha borrado)', 503);
  }
}
