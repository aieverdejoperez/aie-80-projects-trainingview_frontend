// GET/PUT /api/siku/admin/settings — ajustes runtime del servicio. Hoy: el kill
// switch global (apagar /stream, /daily y los tools LLM del MCP sin redeploy).
// El PUT exige un motivo (queda en updated_reason — auditable); el back-office añade
// además su propio emitAudit CRITICAL.

import { readKillSwitch, setKillSwitch } from '../../_lib/admin-settings';
import { adminGuard, jsonError } from '../_lib/guard';
import { SettingsBodySchema } from '../_lib/params';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  try {
    const state = await readKillSwitch(guard.pool);
    return Response.json({
      kill_switch: state.on,
      updated_at: state.updatedAt,
      updated_reason: state.updatedReason,
    });
  } catch (err) {
    console.error('[siku] admin/settings GET falló:', err instanceof Error ? err.message : err);
    return jsonError('Error leyendo los ajustes', 503);
  }
}

export async function PUT(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError('Body no es JSON válido', 400);
  }
  const body = SettingsBodySchema.safeParse(rawBody);
  if (!body.success) {
    const first = body.error.issues[0];
    return jsonError(`Body inválido: ${first?.path.join('.')} — ${first?.message}`, 400);
  }

  try {
    await setKillSwitch(guard.pool, body.data.kill_switch, body.data.reason);
    const state = await readKillSwitch(guard.pool);
    return Response.json({
      kill_switch: state.on,
      updated_at: state.updatedAt,
      updated_reason: state.updatedReason,
    });
  } catch (err) {
    console.error('[siku] admin/settings PUT falló:', err instanceof Error ? err.message : err);
    return jsonError('Error aplicando los ajustes (NO se han aplicado)', 503);
  }
}
