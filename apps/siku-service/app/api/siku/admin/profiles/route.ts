import { z } from 'zod';
import { getChatProfiles, upsertChatProfile } from '../../_lib/chat-profiles';
import { adminGuard, jsonError } from '../_lib/guard';

export const runtime = 'nodejs';

const ProfileSchema = z.object({
  id: z.string().min(1).max(100),
  name: z.string().min(1).max(255),
  system_prompt: z.string().min(1),
  enabled_skills: z.array(z.string()),
});

export async function GET(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  try {
    const profiles = await getChatProfiles(guard.pool);
    return Response.json(Object.values(profiles));
  } catch (err) {
    console.error('[siku] admin/profiles GET falló:', err instanceof Error ? err.message : err);
    return jsonError('Error leyendo perfiles de chat', 503);
  }
}

export async function POST(request: Request): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonError('Body no es JSON válido', 400);
  }

  const body = ProfileSchema.safeParse(rawBody);
  if (!body.success) {
    const first = body.error.issues[0];
    return jsonError(`Body inválido: ${first?.path.join('.')} — ${first?.message}`, 400);
  }

  try {
    await upsertChatProfile(guard.pool, body.data);
    return Response.json({ success: true, id: body.data.id });
  } catch (err) {
    console.error('[siku] admin/profiles POST falló:', err instanceof Error ? err.message : err);
    return jsonError('Error guardando el perfil de chat', 503);
  }
}
