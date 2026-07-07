// GET /api/siku/admin/memory — listado de memorias por atleta (F4): user_id opaco,
// consentimiento, última actualización y número de facts. Los facts en sí NO salen en
// el listado (potencial dato de salud): el borrado RGPD admin vive en [userId].

import { isAthleteMemoryEnabled } from '../../_lib/athlete-memory';
import { listMemoryAthletes } from '../_lib/admin-queries';
import { adminGuard, jsonError } from '../_lib/guard';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  try {
    const athletes = await listMemoryAthletes(guard.pool);
    return Response.json({ enabled: isAthleteMemoryEnabled(), athletes });
  } catch (err) {
    console.error('[siku] admin/memory falló:', err instanceof Error ? err.message : err);
    return jsonError('Error leyendo la memoria por atleta', 503);
  }
}
