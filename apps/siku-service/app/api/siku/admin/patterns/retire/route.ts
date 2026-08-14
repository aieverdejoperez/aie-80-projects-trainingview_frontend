// POST /api/siku/admin/patterns/retire — retiro manual de un patrón (decisión humana
// del panel: un patrón activo que sirve contenido malo se corta sin esperar al decay
// automático §3.4). El motivo viaja en el body y queda en el audit trail del
// back-office (emitAudit); aquí solo se aplica el UPDATE.

import { retirePattern } from '../../_lib/admin-queries';
import { adminGuard, jsonError } from '../../_lib/guard';
import { RetirePatternBodySchema } from '../../_lib/params';

export const runtime = 'nodejs';

export async function POST(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError('Body no es JSON válido', 400);
  }
  const body = RetirePatternBodySchema.safeParse(rawBody);
  if (!body.success) {
    const first = body.error.issues[0];
    return jsonError(`Body inválido: ${first?.path.join('.')} — ${first?.message}`, 400);
  }

  try {
    const retired = await retirePattern(guard.pool, body.data.pattern_key);
    if (!retired) return jsonError('Patrón no encontrado', 404);
    return Response.json({ retired: true });
  } catch (err) {
    console.error('[siku] admin/patterns/retire falló:', err instanceof Error ? err.message : err);
    return jsonError('Error retirando el patrón', 503);
  }
}
