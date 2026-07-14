import { ADMIN_MOCK_COOKIE, ADMIN_SESSION_COOKIE, ADMIN_SID_COOKIE } from '@/lib/admin/cookie';
import {
  ADMIN_PANEL_PREFIX,
  ADMIN_PREFIX,
  ADMIN_PUBLIC_PATHS_NO_LOCALE,
  ADMIN_ROUTES,
} from '@/lib/admin/routes';
import { DEFAULT_LOCALE, SUPPORTED_LOCALES } from '@/lib/i18n-admin/locales';
import { type NextRequest, NextResponse } from 'next/server';

// ============================================================================
// Middleware del back-office — routing locale-prefixed (`/<locale>/...`).
// ----------------------------------------------------------------------------
// Dos superficies bajo el locale: AUTH (público) directo bajo `/<locale>`
// (`/login*`, `/forbidden`) y el PANEL (autenticado) bajo el segmento `admin`
// (`/<locale>/admin/*`). TODO el routing se deriva del config (routes-config.ts
// vía routes.ts): ni el locale ni el segmento `admin`/`login`/`forbidden`
// aparecen como literal aquí. Responsabilidades, en orden:
//   1. Saltar infra (_next, api, ficheros).
//   2. Host allowlist en producción (boundary server-side, M5/TV-678).
//   3. Compat legacy: `/admin/*` (sin locale) → `/<DEFAULT>/...` (308).
//   4. Asegurar prefijo de locale: cualquier ruta sin locale → prepende DEFAULT.
//   5. Guard de auth sobre la parte de la ruta sin el locale (`rest`).
// ============================================================================

const SUPPORTED = SUPPORTED_LOCALES as readonly string[];
const DEFAULT = DEFAULT_LOCALE;

// Derivados del SSoT (routes-config.ts), SIN prefijo de locale:
//   - PANEL: el segmento del panel autenticado (`/admin`).
//   - PUBLIC_PATHS: rutas accesibles sin sesión (`/login*`, `/forbidden`).
//   - LOGIN: el path de login (`/login`), derivado quitando el prefijo de locale
//     al builder canónico — no se escribe el literal aquí.
const PANEL = ADMIN_PANEL_PREFIX;
const PUBLIC_PATHS = ADMIN_PUBLIC_PATHS_NO_LOCALE;
const LOGIN = ADMIN_ROUTES.login().slice(ADMIN_PREFIX.length) || '/';
const DASHBOARD_NO_LOCALE = ADMIN_ROUTES.dashboard().slice(ADMIN_PREFIX.length);

// M5 (TV-678, audit 2026-05-21): allowlist de hosts donde se sirve el back-office.
// Configurable via env ADMIN_HOSTS (CSV) para no hardcodear infraestructura. Los
// defaults son los dominios conocidos; el enforcement de producción solo se activa
// cuando ops define ADMIN_HOSTS explícitamente (así no rompe si el dominio real difiere).
const ADMIN_HOSTS_ENV = process.env.ADMIN_HOSTS;
const ADMIN_HOSTS = (ADMIN_HOSTS_ENV ?? 'admin.trainingview.com,admin.trainingview.dev')
  .split(',')
  .map((h) => h.trim())
  .filter(Boolean);

/** ¿`rest` cae dentro de una ruta pública (exacta o sub-ruta)? */
function isPublicPath(rest: string): boolean {
  return PUBLIC_PATHS.some((p) => rest === p || rest.startsWith(`${p}/`));
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') ?? '';

  // 1. Infra: nunca tocar assets, API ni ficheros con extensión. `/bff-siku` es un
  // route handler server-side (proxy al siku-service) SIN locale: prependearle `/es`
  // lo rompería con un 307→404; su auth la hace el propio route (cookie de operador).
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/bff') ||
    pathname.startsWith('/bff-siku') ||
    pathname === '/auth/login/sso' ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  // 2. M5: en producción, el back-office solo responde desde un host admin permitido.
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

  // 3. Compat del esquema antiguo SIN locale (`/admin/...`) → nuevo CON locale (308).
  //   - `/admin` + ruta pública (login/forbidden) → `/<DEFAULT>/<ruta>` (auth fuera de /admin).
  //   - `/admin/<panelPage>` → `/<DEFAULT>/admin/<panelPage>` (el panel mantiene `admin`).
  //   - `/admin` a secas → raíz del locale `/<DEFAULT>`.
  // Solo aplica cuando `/admin` NO va precedido de locale (el panel real es `/es/admin/*`).
  const seg1raw = pathname.split('/')[1] ?? '';
  if (!SUPPORTED.includes(seg1raw) && (pathname === PANEL || pathname.startsWith(`${PANEL}/`))) {
    const stripped = pathname.slice(PANEL.length) || '/'; // p.ej. '/login', '/users', '/'
    let target: string;
    if (stripped === '/') {
      target = `/${DEFAULT}`;
    } else if (isPublicPath(stripped)) {
      // auth vive fuera de /admin → /<DEFAULT>/login*  ·  /<DEFAULT>/forbidden
      target = `/${DEFAULT}${stripped}`;
    } else {
      // página de panel → conserva el segmento admin: /<DEFAULT>/admin/<page>
      target = `/${DEFAULT}${PANEL}${stripped}`;
    }
    return NextResponse.redirect(new URL(target, request.url), 308);
  }

  // 4. Asegurar prefijo de locale: si el primer segmento no es un locale
  // soportado (incluye la raíz `/`), prepende el locale por defecto.
  if (!SUPPORTED.includes(seg1raw)) {
    const target = `/${DEFAULT}${pathname === '/' ? '' : pathname}`;
    return NextResponse.redirect(new URL(target, request.url));
  }

  // 5. Ya hay locale. `rest` = la ruta sin el `/<locale>` (p.ej. '/admin/dashboard', '/login', '/').
  const locale = seg1raw;
  const rest = pathname.slice(locale.length + 1) || '/';
  const isPublic = isPublicPath(rest);
  // TV-758: gate real = tv_admin_sid (HttpOnly, solo puede emitirlo el servidor).
  // tv_admin_session sigue existiendo para hidratación de display en cliente,
  // pero YA NO controla el acceso — un atacante podía forjarlo desde JS.
  // En mock (dev) se acepta tv_admin_mock; en prod SOLO tv_admin_sid vale.
  const cookie =
    request.cookies.get(ADMIN_SID_COOKIE)?.value ??
    request.cookies.get(ADMIN_MOCK_COOKIE)?.value ??
    // Fallback temporal: en dev sin ADMIN_API_INTERNAL_ORIGIN configurada, el
    // route /api/admin/session puede no estar disponible aún → acepta el cookie
    // legacy solo si NODE_ENV !== production.
    (process.env.NODE_ENV !== 'production'
      ? request.cookies.get(ADMIN_SESSION_COOKIE)?.value
      : undefined);

  // 6. Raíz del locale (`/<locale>`) → dashboard si hay sesión, login si no.
  if (rest === '/') {
    return NextResponse.redirect(
      new URL(`/${locale}${cookie ? DASHBOARD_NO_LOCALE : LOGIN}`, request.url),
    );
  }

  // 7. Sin sesión + ruta privada → login con `continue` para volver tras autenticar.
  if (!cookie && !isPublic) {
    const loginUrl = new URL(`/${locale}${LOGIN}`, request.url);
    loginUrl.searchParams.set('continue', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 8. Con sesión + en el login → dashboard (no re-mostrar el login a autenticados).
  if (cookie && rest === LOGIN) {
    return NextResponse.redirect(new URL(`/${locale}${DASHBOARD_NO_LOCALE}`, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
