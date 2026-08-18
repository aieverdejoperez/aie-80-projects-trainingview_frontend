import { type NextRequest, NextResponse } from 'next/server';

// BFF proxy — back-office (TV-758).
//
// Espejo de apps/web/app/bff/[...path]/route.ts adaptado al panel admin:
//   - Lee ADMIN_API_INTERNAL_ORIGIN (red privada de Railway) en lugar de API_INTERNAL_ORIGIN.
//   - El browser llama a /bff/api/v1/<path> (same-origin). Este handler reenvía
//     server-side a la red privada, de modo que las cookies HttpOnly del backend
//     (refreshToken backoffice) llegan al dominio del back-office Next.js, donde
//     el middleware puede leerlas.
//
// Activo cuando NEXT_PUBLIC_API_TRANSPORT=proxy (back-office). En modo direct
// este route existe pero no se usa.

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STRIP_REQUEST_HEADERS = new Set([
  'host',
  'connection',
  'content-length',
  'transfer-encoding',
  'keep-alive',
  'upgrade',
]);

const STRIP_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-encoding',
  'content-length',
]);

function internalOrigin(): string | null {
  const origin = process.env.ADMIN_API_INTERNAL_ORIGIN;
  if (!origin) return null;
  return origin.replace(/\/$/, '');
}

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
        message: 'ADMIN_API_INTERNAL_ORIGIN no configurada',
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
  forwardHeaders.set('X-TV-Forwarded-By', 'bff-backoffice');

  const method = request.method.toUpperCase();
  const hasBody = method !== 'GET' && method !== 'HEAD';
  const body = hasBody ? await request.arrayBuffer() : undefined;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body,
      redirect: 'manual',
      // @ts-expect-error — duplex requerido por Node fetch cuando hay body
      duplex: hasBody ? 'half' : undefined,
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'bff_upstream_unreachable', message: String(err) },
      { status: 502 },
    );
  }

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    if (!STRIP_RESPONSE_HEADERS.has(key.toLowerCase())) {
      responseHeaders.set(key, value);
    }
  });

  const setCookies = upstream.headers.getSetCookie?.() ?? [];
  for (const cookie of setCookies) {
    responseHeaders.append('set-cookie', cookie);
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
