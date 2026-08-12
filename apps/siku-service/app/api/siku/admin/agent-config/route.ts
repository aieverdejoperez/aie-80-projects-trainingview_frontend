import { readAgentConfig, setAgentConfig } from '../../_lib/admin-settings';
import { adminGuard, jsonError } from '../_lib/guard';
import { AgentConfigBodySchema } from '../_lib/params';

export const runtime = 'nodejs';

export async function GET(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  try {
    const state = await readAgentConfig(guard.pool);
    return Response.json({
      config: state.config,
      updated_at: state.updatedAt,
      updated_reason: state.updatedReason,
    });
  } catch (err) {
    console.error('[siku] admin/agent-config GET falló:', err instanceof Error ? err.message : err);
    return jsonError('Error leyendo la configuración del agente', 503);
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
  const body = AgentConfigBodySchema.safeParse(rawBody);
  if (!body.success) {
    const first = body.error.issues[0];
    return jsonError(`Body inválido: ${first?.path.join('.')} — ${first?.message}`, 400);
  }

  try {
    const { reason, ...configData } = body.data;
    await setAgentConfig(guard.pool, configData, reason);
    const state = await readAgentConfig(guard.pool);
    return Response.json({
      config: state.config,
      updated_at: state.updatedAt,
      updated_reason: state.updatedReason,
    });
  } catch (err) {
    console.error('[siku] admin/agent-config PUT falló:', err instanceof Error ? err.message : err);
    return jsonError('Error aplicando la configuración del agente', 503);
  }
}
