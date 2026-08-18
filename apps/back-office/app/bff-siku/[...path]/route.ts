import { type NextRequest, NextResponse } from 'next/server';
import { authorizeOperator, requiredPermissionFor } from '../_lib/authorize-operator';

// BFF proxy → siku-service (panel SIKU admin).
//
// Clon de app/bff/[...path]/route.ts adaptado al TERCER origen del panel: el motor
// SIKU (apps/siku-service), que NO es BackofficeApi. Diferencias deliberadas:
//   - Upstream = SIKU_SERVICE_ORIGIN (server-side; fallback localhost:3300 en dev).
//   - Añade `Authorization: Bearer ${SIKU_ADMIN_SECRET}` SERVER-SIDE. El secreto
//     jamás viaja al browser (no es NEXT_PUBLIC_*) — mismo esquema service-to-service
//     que el MCP de siku-service (fail-closed allí: sin secreto → 501).
//   - AUTORIZACIÓN REAL (no solo presencia de cookie): el siku-service confía en el
//     secreto de servicio, así que si este proxy no autentica al operador NADIE lo hace.
//     Validamos el access token del operador (Authorization Bearer que envía el panel)
//     contra el BackofficeApi (/backoffice/me) y exigimos el permiso siku.* de la acción
//     — el `tv_admin_sid` (mera presencia) era falsificable. Ver _lib/authorize-operator.
//   - Path allowlist: SOLO `api/siku/admin/*` es proxeable. Nada más del motor
//     (stream/daily/feedback/mcp) se expone por aquí.
//   - NO reenvía cookies ni el Bearer del operador al upstream (siku-service no los usa;
//     su Bearer es el SIKU_ADMIN_SECRET).

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const STRIP_RESPONSE_HEADERS = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'content-encoding',
  'content-length',
]);

function sikuOrigin(): string {
  const origin = process.env.SIKU_SERVICE_ORIGIN || 'http://localhost:3300';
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

/** Solo el surface admin del motor es proxeable desde el back-office. */
function isAllowedSikuAdminPath(path: readonly string[]): boolean {
  return path.length >= 3 && path[0] === 'api' && path[1] === 'siku' && path[2] === 'admin';
}

async function proxy(request: NextRequest, path: string[]): Promise<Response> {
  const secret = process.env.SIKU_ADMIN_SECRET;
  if (!secret) {
    // Sin secreto configurado en el back-office el panel no puede hablar con el
    // motor: mismo contrato que el 501 del propio siku-service (admin deshabilitado)
    // para que la UI muestre un único estado "no conectado".
    return NextResponse.json(
      {
        error: 'bff_siku_disabled',
        message: 'SIKU_ADMIN_SECRET no configurada',
      },
      { status: 501 },
    );
  }

  if (!isSafeProxyPath(path) || !isAllowedSikuAdminPath(path)) {
    return NextResponse.json({ error: 'bff_bad_path', message: 'Ruta no válida' }, { status: 400 });
  }

  // Autorización real: valida el access token del operador contra el BackofficeApi y
  // exige el permiso siku.* de la acción (GET→read, PUT settings→kill_switch, resto de
  // mutaciones→write). El token viaja en Authorization desde el panel (same-origin).
  const bearer = request.headers.get('authorization');
  const accessToken = bearer?.toLowerCase().startsWith('bearer ')
    ? bearer.slice(7).trim()
    : undefined;
  const required = requiredPermissionFor(request.method, path.slice(3));
  const auth = await authorizeOperator(accessToken, required);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error, message: auth.message }, { status: auth.status });
  }

  const search = request.nextUrl.search;
  const targetUrl = `${sikuOrigin()}/${path.join('/')}${search}`;

  const forwardHeaders = new Headers();
  const contentType = request.headers.get('content-type');
  if (contentType) forwardHeaders.set('content-type', contentType);
  forwardHeaders.set('Authorization', `Bearer ${secret}`);
  forwardHeaders.set('X-TV-Forwarded-By', 'bff-siku-backoffice');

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
export const DELETE = handler;
