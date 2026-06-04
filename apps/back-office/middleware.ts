import { ADMIN_MOCK_COOKIE, ADMIN_SESSION_COOKIE } from '@/lib/admin/cookie';
import { ADMIN_PREFIX, ADMIN_PUBLIC_PATHS, ADMIN_ROUTES } from '@/lib/admin/routes';
import { type NextRequest, NextResponse } from 'next/server';

// M5 (TV-678, audit 2026-05-21): allowlist de hosts donde se sirve el back-office.
// Configurable via env ADMIN_HOSTS (CSV) para no hardcodear infraestructura. Los
// defaults son los dominios conocidos; el enforcement de producción solo se activa
// cuando ops define ADMIN_HOSTS explícitamente (así no rompe si el dominio real difiere).
const ADMIN_HOSTS_ENV = process.env.ADMIN_HOSTS;
const ADMIN_HOSTS = (ADMIN_HOSTS_ENV ?? 'admin.trainingview.com,admin.trainingview.dev')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') ?? '';

  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  // M5: en producción, el back-office solo responde desde un host admin permitido.
  // Boundary server-side (no UI): si el host no está en el allowlist configurado → 404.
  // Solo enforce cuando ADMIN_HOSTS está definido en el entorno para evitar bloquear
  // un despliegue cuyo dominio real aún no se haya añadido al allowlist.
  if (process.env.NODE_ENV === 'production' && ADMIN_HOSTS_ENV) {
    const hostname = host.split(':')[0];
    const allowed = ADMIN_HOSTS.some((h) => hostname === h);
    if (!allowed) {
      return new NextResponse(null, { status: 404 });
    }
  }

  const isAdminHost = ADMIN_HOSTS.some((h) => host === h || host.startsWith(`${h}:`));
  if (isAdminHost && !pathname.startsWith(ADMIN_PREFIX)) {
    const rewritten = pathname === '/' ? ADMIN_ROUTES.login() : `${ADMIN_PREFIX}${pathname}`;
    return NextResponse.rewrite(new URL(rewritten, request.url));
  }

  if (pathname.startsWith(ADMIN_PREFIX)) {
    const isAdminPublic = ADMIN_PUBLIC_PATHS.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    );
    const adminCookie =
      request.cookies.get(ADMIN_SESSION_COOKIE)?.value ??
      request.cookies.get(ADMIN_MOCK_COOKIE)?.value;

    if (!adminCookie && !isAdminPublic) {
      const loginUrl = new URL(ADMIN_ROUTES.login(), request.url);
      loginUrl.searchParams.set('continue', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (adminCookie && (pathname === ADMIN_ROUTES.login() || pathname === ADMIN_PREFIX)) {
      return NextResponse.redirect(new URL(ADMIN_ROUTES.dashboard(), request.url));
    }

    return NextResponse.next();
  }

  if (pathname === '/') {
    return NextResponse.rewrite(new URL(ADMIN_ROUTES.login(), request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
