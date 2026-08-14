import { SikuAuthError, requireSikuAuth } from '../_lib/auth';
import { handlePreflight, withCors } from '../_lib/cors';
import { getPool } from '../_lib/db';

export function OPTIONS(request: Request): Response {
  return handlePreflight(request, 'GET, OPTIONS');
}

export async function GET(request: Request): Promise<Response> {
  let auth: ReturnType<typeof requireSikuAuth>;
  try {
    auth = requireSikuAuth(request);
  } catch (err) {
    if (err instanceof SikuAuthError) {
      return withCors(Response.json({ error: err.message }, { status: 401 }), request);
    }
    throw err;
  }

  const pool = getPool();
  if (!pool) {
    return withCors(Response.json({ conversations: [] }), request);
  }

  try {
    const { searchParams } = new URL(request.url);
    const limit = Number.parseInt(searchParams.get('limit') || '50', 10);
    const offset = Number.parseInt(searchParams.get('offset') || '0', 10);

    const res = await pool.query(
      `SELECT id, title, surface, status, created_at, updated_at, message_count
			 FROM siku_conversations
			 WHERE user_id = $1 AND status != 'archived'
			 ORDER BY updated_at DESC
             LIMIT $2 OFFSET $3`,
      [auth.userId, limit, offset],
    );
    return withCors(Response.json({ conversations: res.rows }), request);
  } catch (err) {
    console.error('[siku] GET /conversations error:', err);
    return withCors(Response.json({ error: 'Internal server error' }, { status: 500 }), request);
  }
}
