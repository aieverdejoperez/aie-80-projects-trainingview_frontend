import { SikuAuthError, requireSikuAuth } from '../../_lib/auth';
import { handlePreflight, withCors } from '../../_lib/cors';
import { getPool } from '../../_lib/db';

export function OPTIONS(request: Request): Response {
  return handlePreflight(request, 'GET, DELETE, OPTIONS');
}

export async function GET(
  request: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const params = await props.params;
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
    return withCors(Response.json({ error: 'No database configured' }, { status: 503 }), request);
  }

  try {
    const convRes = await pool.query(
      "SELECT id, title, surface, status, user_id, created_at, updated_at, message_count FROM siku_conversations WHERE id = $1 AND status != 'archived'",
      [params.id],
    );

    if (convRes.rowCount === 0) {
      return withCors(Response.json({ error: 'Conversation not found' }, { status: 404 }), request);
    }

    if (convRes.rows[0].user_id !== auth.userId) {
      return withCors(Response.json({ error: 'Forbidden' }, { status: 403 }), request);
    }

    const turnsRes = await pool.query(
      'SELECT id, raw_request, output_blocks, created_at FROM siku_turns WHERE conversation_id = $1 ORDER BY created_at ASC',
      [params.id],
    );

    const conversation = convRes.rows[0];
    delete conversation.user_id;
    conversation.messages = turnsRes.rows.map((row: any) => ({
      id: row.id,
      request: row.raw_request,
      response: row.output_blocks ? JSON.parse(row.output_blocks) : null,
      createdAt: row.created_at,
    }));

    return withCors(Response.json(conversation), request);
  } catch (err) {
    console.error('[siku] GET /conversations/[id] error:', err);
    return withCors(Response.json({ error: 'Internal server error' }, { status: 500 }), request);
  }
}

export async function DELETE(
  request: Request,
  props: { params: Promise<{ id: string }> },
): Promise<Response> {
  const params = await props.params;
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
    return withCors(Response.json({ error: 'No database configured' }, { status: 503 }), request);
  }

  try {
    const check = await pool.query('SELECT user_id FROM siku_conversations WHERE id = $1', [
      params.id,
    ]);
    if (check.rowCount === 0) {
      return withCors(Response.json({ error: 'Not found' }, { status: 404 }), request);
    }
    if (check.rows[0].user_id !== auth.userId) {
      return withCors(Response.json({ error: 'Forbidden' }, { status: 403 }), request);
    }

    await pool.query(
      "UPDATE siku_conversations SET status = 'archived', updated_at = now() WHERE id = $1",
      [params.id],
    );
    return withCors(Response.json({ success: true }), request);
  } catch (err) {
    console.error('[siku] DELETE /conversations/[id] error:', err);
    return withCors(Response.json({ error: 'Internal server error' }, { status: 500 }), request);
  }
}
