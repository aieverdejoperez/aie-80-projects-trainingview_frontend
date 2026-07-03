// CORS for apps/siku-service — this service is called cross-origin by apps/web, the
// external app, and (later) desktop/S5 MCP clients (SIKU_SPEC.md §2.1 v1.2). There is
// no same-origin path anymore now that the engine lives outside apps/web.
//
// Auth travels as `Authorization: Bearer <token>` (see auth.ts), never cookies — so
// `Access-Control-Allow-Credentials` is not needed; the browser doesn't gate a plain
// Bearer header behind `credentials: 'include'`.
//
// [v1.2] `SIKU_ALLOWED_ORIGINS` is a comma-separated list of rules:
// - exact origin, e.g. `http://localhost:3100` (used for dev, any scheme)
// - `*.<domain>` suffix rule, e.g. `*.trainingview.es` — matches HTTPS-only, any
//   subdomain OR the bare apex (`https://trainingview.es`, `https://beta.trainingview.es`,
//   a future external-app subdomain, etc.), so a new subdomain never needs a config
//   change. The header always echoes back the exact validated `Origin` the browser
//   sent — never a literal wildcard, which `Access-Control-Allow-Origin` can't express
//   for a set of origins anyway.

interface ExactRule {
  type: 'exact';
  value: string;
}
interface SuffixRule {
  type: 'suffix';
  domain: string;
}

const ALLOWED_RULES: (ExactRule | SuffixRule)[] = (process.env.SIKU_ALLOWED_ORIGINS ?? '')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean)
  .map((entry) =>
    entry.startsWith('*.')
      ? { type: 'suffix', domain: entry.slice(2) }
      : { type: 'exact', value: entry },
  );

function matchesRule(origin: string, rule: ExactRule | SuffixRule): boolean {
  if (rule.type === 'exact') return origin === rule.value;
  try {
    const url = new URL(origin);
    if (url.protocol !== 'https:') return false;
    return url.hostname === rule.domain || url.hostname.endsWith(`.${rule.domain}`);
  } catch {
    return false;
  }
}

function resolveAllowedOrigin(request: Request): string | null {
  const origin = request.headers.get('origin');
  if (!origin) return null;
  return ALLOWED_RULES.some((rule) => matchesRule(origin, rule)) ? origin : null;
}

/** Attach on every response (success or error) that could be read cross-origin. */
export function withCors(response: Response, request: Request): Response {
  const allowOrigin = resolveAllowedOrigin(request);
  if (!allowOrigin) return response;
  response.headers.set('Access-Control-Allow-Origin', allowOrigin);
  response.headers.set('Vary', 'Origin');
  return response;
}

/**
 * Call from an `OPTIONS` route export. Returns the full preflight response.
 * `allowMethods` default cubre los endpoints POST históricos; rutas con otros verbos
 * (GET/DELETE /api/siku/memory — F4) pasan su propia lista.
 */
export function handlePreflight(request: Request, allowMethods = 'POST, OPTIONS'): Response {
  const allowOrigin = resolveAllowedOrigin(request);
  if (!allowOrigin) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': allowOrigin,
      'Access-Control-Allow-Methods': allowMethods,
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
      Vary: 'Origin',
    },
  });
}
