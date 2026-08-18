import { type NextRequest, NextResponse } from 'next/server';

// BFF proxy — solo activo cuando NEXT_PUBLIC_API_TRANSPORT=proxy.
//
// El browser llama a /bff/api/v1/<path> (same-origin). Este handler reenvía
// server-side a la red privada de Railway (API_INTERNAL_ORIGIN), de modo que
// la API real NUNCA queda expuesta a internet. Las cookies httpOnly de auth
// viajan same-origin (más seguro y sin CORS).
//
// API_INTERNAL_ORIGIN ejemplo: http://backend.railway.internal:8080
// (private networking de Railway, alcanzable solo desde dentro del proyecto).
//
// En modo direct este route existe pero no se usa: el browser llama directo
// a la API pública y nunca toca /bff.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// Headers que no se deben reenviar (hop-by-hop + los que recalcula fetch).
const STRIP_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'expect',
  'transfer-encoding',
  'keep-alive',
  'upgrade',
]);

// Headers que no se deben devolver al browser tal cual.
const STRIP_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-encoding',
  'content-length',
  'set-cookie',
]);

function rewriteCookiePathForBff(cookie: string): string {
  return cookie.replace(/;\s*path=\/api\/v1\/auth(?=;|$)/i, '; Path=/bff/api/v1/auth');
}

function internalOrigin(): string | null {
  const origin = process.env.API_INTERNAL_ORIGIN;
  if (!origin) return null;
  return origin.replace(/\/$/, '');
}

// M-1 (audit seguridad): anti path-traversal. El origin es fijo (red privada), pero
// el catch-all `[...path]` no se validaba. Rechazamos cualquier segmento que permita
// salir del prefijo esperado: vacío, `.`/`..`, backslash, o traversal codificado.
const SAFE_PROXY_SEGMENT = /^[A-Za-z0-9._~%@:!$&'()*+,;=-]+$/;
function isSafeProxyPath(path: readonly string[]): boolean {
  return (
    path.length > 0 &&
    path.every(
      (seg) =>
        seg.length > 0 &&
        seg !== '.' &&
        seg !== '..' &&
        !seg.includes('\\') &&
        !/%2e%2e|%2f|%5c/i.test(seg) &&
        SAFE_PROXY_SEGMENT.test(seg),
    )
  );
}

async function proxy(request: NextRequest, path: string[]): Promise<Response> {
  const origin = internalOrigin();
  if (!origin) {
    return NextResponse.json(
      {
        error: 'bff_misconfigured',
        message: 'API_INTERNAL_ORIGIN no configurada',
      },
      { status: 500 },
    );
  }

  if (!isSafeProxyPath(path)) {
    return NextResponse.json({ error: 'bff_bad_path', message: 'Ruta no válida' }, { status: 400 });
  }

  const search = request.nextUrl.search;
  const targetUrl = `${origin}/${path.join('/')}${search}`;

  const forwardHeaders = new Headers();
  request.headers.forEach((value, key) => {
    if (!STRIP_REQUEST_HEADERS.has(key.toLowerCase())) {
      forwardHeaders.set(key, value);
    }
  });
  // Trazabilidad: el backend sabe que la request llegó vía BFF, no directa.
  forwardHeaders.set('X-TV-Forwarded-By', 'bff');

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? Buffer.from(await request.arrayBuffer()) : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body,
      redirect: 'manual',
    });
  } catch (err) {
    console.error('[bff] upstream request failed', {
      method,
      targetUrl,
      error: err,
    });
    return NextResponse.json(
      {
        error: 'bff_upstream_unreachable',
        message: 'No se pudo contactar con el API interno',
      },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!STRIP_RESPONSE_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  // Set-Cookie puede venir múltiple; getSetCookie preserva cada uno.
  const setCookies = upstream.headers.getSetCookie?.() ?? [];
  for (const cookie of setCookies) {
    responseHeaders.append('set-cookie', rewriteCookiePathForBff(cookie));
  }

  return new Response(upstream.body, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

type RouteContext = { params: Promise<{ path: string[] }> };

async function handler(request: NextRequest, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  return proxy(request, path);
}

export const GET = handler;
export const POST = handler;
export const PUT = handler;
export const PATCH = handler;
export const DELETE = handler;
export const HEAD = handler;
export const OPTIONS = handler;
