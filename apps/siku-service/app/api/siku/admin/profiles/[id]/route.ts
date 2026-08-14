import { deleteChatProfile } from '../../../_lib/chat-profiles';
import { adminGuard, jsonError } from '../../_lib/guard';

export const runtime = 'nodejs';

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
): Promise<Response> {
  const guard = await adminGuard(request);
  if (guard instanceof Response) return guard;

  const { id } = await params;
  if (!id) return jsonError('Falta ID del perfil', 400);

  try {
    await deleteChatProfile(guard.pool, id);
    return Response.json({ success: true, id });
  } catch (err) {
    console.error(
      `[siku] admin/profiles/[${id}] DELETE falló:`,
      err instanceof Error ? err.message : err,
    );
    return jsonError('Error eliminando el perfil de chat', 503);
  }
}
