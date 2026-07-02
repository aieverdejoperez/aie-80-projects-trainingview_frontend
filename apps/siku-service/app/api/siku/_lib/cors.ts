// CORS for apps/siku-service — this service is called cross-origin by apps/web, the
// external app, and (later) desktop/S5 MCP clients (SIKU_SPEC.md §2.1 v1.2). There is
// no same-origin path anymore now that the engine lives outside apps/web.
//
// Auth travels as `Authorization: Bearer <token>` (see auth.ts), never cookies — so
// `Access-Control-Allow-Credentials` is not needed; the browser doesn't gate a plain
// Bearer header behind `credentials: 'include'`.
//
// `SIKU_ALLOWED_ORIGINS` is a comma-separated allow-list of exact origins (e.g.
// `https://beta.trainingview.es,https://app.trainingview.es`). No wildcard support —
// SIKU_SPEC.md §12 treats this endpoint as sensitive (LLM calls + user data in
// context), so the allow-list must stay explicit.

const ALLOWED_ORIGINS = (process.env.SIKU_ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

function resolveAllowedOrigin(request: Request): string | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;
  return ALLOWED_ORIGINS.includes(origin) ? origin : null;
}

/** Attach on every response (success or error) that could be read cross-origin. */
export function withCors(response: Response, request: Request): Response {
  const allowOrigin = resolveAllowedOrigin(request);
  if (!allowOrigin) return response;
  response.headers.set('Access-Control-Allow-Origin', allowOrigin);
  response.headers.set('Vary', 'Origin');
  return response;
}

/** Call from an `OPTIONS` route export. Returns the full preflight response. */
export function handlePreflight(request: Request): Response {
  const allowOrigin = resolveAllowedOrigin(request);
  if (!allowOrigin) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    },
  });
}
