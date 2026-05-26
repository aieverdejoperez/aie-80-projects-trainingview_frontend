import { type NextRequest, NextResponse } from 'next/server';

// Mock auth middleware — implements feedback_dev_auth_ux.md rules v2:
//
//   Public routes (accessible without auth):
//     /                    → Landing (R001.C001)
//     /login, /register,
//     /recovery, /legal,
//     /pricing, /empresa,
//     /contact, /soporte,
//     /blog, /casos,
//     /press, /carreras,
//     /siku, /train-link   → Public marketing pages
//
//   Protected (require auth):
//     /inicio               → Home Dashboard
//     /feed, /mensajes, /planning, /monitoring, /social-training,
//     /negocio, /train-link/*, /marketplace, /settings, /perfil
//
//   Dev convention: when app boots without a cookie, we set tv_mock_auth based on
//   NEXT_PUBLIC_MOCK_AUTH_DEFAULT so the default entry enters directly into /inicio
//   (bypass Landing) for faster visual iteration.
//   Logout → clears cookie → next `/` renders Landing.

const PUBLIC_PREFIXES = [
  '/login',
  '/register',
  '/recovery',
  '/legal',
  '/pricing',
  '/features',
  '/faq',
  '/empresa',
  '/contact',
  '/soporte',
  '/blog',
  '/casos',
  '/press',
  '/carreras',
  '/siku',
];

const AUTH_COOKIE = 'tv_mock_auth';

// Backoffice (R025) — ADRs admin-001/002. Path-based dev / subdomain staging+prod.
// Detalle frontend/docs/adrs/admin-001-routing-strategy.md.
const ADMIN_PREFIX = '/admin';
const ADMIN_PUBLIC_PATHS = [
  '/admin/login',
  '/admin/login/2fa',
  '/admin/login/recovery',
  '/admin/login/locked',
];
const ADMIN_MOCK_COOKIE = 'tv_admin_mock';
const ADMIN_HOSTS = ['admin.trainingview.com', 'admin.trainingview.dev'];

// Step-up auth: cuando user llega de sesión global app principal con cookie tv_mock_auth
// pero SIN tv_admin_mock → redirect a /admin/login?stepUp=true (login skip password si email coincide).
// Para EJ-03: detectamos query param ?stepUp=true e indicamos al login que muestre solo 2FA si email match admin.

// 301 alias: PRD §21 usa `/help` mientras CLAUDE.md y frontend usan `/soporte`.
// Resolución 2026-04-25: `/soporte` canónica, `/help/*` redirect 301 a `/soporte/*`.
const ALIAS_REDIRECTS_301: Record<string, string> = {
  '/help': '/soporte',
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const host = request.headers.get('host') ?? '';

  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  // ──────── BACKOFFICE (R025) ────────
  // Subdomain real (staging/prod): admin.trainingview.{com,dev}.
  // Si llega un path != /admin/* → reescribir internamente a /admin/<rest>.
  const isAdminHost = ADMIN_HOSTS.some((h) => host === h || host.startsWith(`${h}:`));
  if (isAdminHost && !pathname.startsWith(ADMIN_PREFIX)) {
    const rewritten = pathname === '/' ? '/admin/dashboard' : `${ADMIN_PREFIX}${pathname}`;
    return NextResponse.rewrite(new URL(rewritten, request.url));
  }

  // /admin/* (path-based dev o tras rewrite subdomain)
  if (pathname.startsWith(ADMIN_PREFIX)) {
    const isAdminPublic = ADMIN_PUBLIC_PATHS.some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    );
    const adminCookie = request.cookies.get(ADMIN_MOCK_COOKIE)?.value;

    // Sin cookie y ruta protegida → redirect login admin
    if (!adminCookie && !isAdminPublic) {
      const loginUrl = new URL('/admin/login', request.url);
      loginUrl.searchParams.set('continue', pathname);
      return NextResponse.redirect(loginUrl);
    }

    // Con cookie y en login → redirect dashboard (evita login innecesario)
    if (adminCookie && (pathname === '/admin/login' || pathname === '/admin')) {
      return NextResponse.redirect(new URL('/admin/dashboard', request.url));
    }

    return NextResponse.next();
  }

  // Acceso accidental a admin desde host normal en staging/prod queda permitido en dev
  // (path-based) pero el AdminShell muestra banner "modo dev path-based".
  // ─────────────────────────────────

  for (const [from, to] of Object.entries(ALIAS_REDIRECTS_301)) {
    if (pathname === from || pathname.startsWith(`${from}/`)) {
      const target = pathname.replace(from, to);
      const url = new URL(target, request.url);
      url.search = request.nextUrl.search;
      return NextResponse.redirect(url, 301);
    }
  }

  const authCookie = request.cookies.get(AUTH_COOKIE)?.value;
  const defaultAuth = process.env.NEXT_PUBLIC_MOCK_AUTH_DEFAULT !== 'false';

  const fromLogout = request.nextUrl.searchParams.get('logout') === '1';

  // First visit: seed cookie with default auth state + if default=true, send to /inicio.
  // Exception: ?logout=1 query forces Landing (post-logout redirect from /logout route).
  if (authCookie === undefined) {
    const response =
      pathname === '/' && defaultAuth && !fromLogout
        ? NextResponse.redirect(new URL('/inicio', request.url))
        : NextResponse.next();
    // SECURITY (TV-543/C3): httpOnly + secure para que XSS no pueda setear la cookie
    // y bypass-ear el auth middleware. Componentes cliente que necesiten saber
    // "estoy logueado" leen el Zustand session store, no la cookie. Audit 2026-05-21.
    response.cookies.set(AUTH_COOKIE, String(fromLogout ? false : defaultAuth), {
      path: '/',
      sameSite: 'lax',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
    });
    return response;
  }

  const isAuth = authCookie === 'true';
  const isPublicPage =
    pathname === '/' || PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  // Public landing (/) + authenticated → take them to /inicio.
  if (isAuth && pathname === '/') {
    return NextResponse.redirect(new URL('/inicio', request.url));
  }

  // Auth-only route without auth → go to landing or /login.
  if (!isAuth && !isPublicPage) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated + on login/register → go to /inicio.
  // Excepciones (rutas SSO/post-verify que pueden quedarse en /login|register/* tras setear cookie):
  //   /register/welcome (R002.C008) — Step 3 personalización tras email verify.
  //   /register/sso (R002.C009) — completion form SSO; cookie se setea al final de la fase.
  //   /login/sso (R002.C010) — callback flow login; cookie se setea entre verifying y redirect a /inicio.
  //   /onboarding/* (R004.Cnnn) — wizard atleta post-registro; protegido pero accesible
  //   con cookie auth (la ruta se trata como app autenticada, NO como public/login).
  const isPostAuthAllowedStep =
    pathname === '/register/welcome' ||
    pathname === '/register/sso' ||
    pathname === '/login/sso' ||
    pathname.startsWith('/onboarding');
  if (
    isAuth &&
    !isPostAuthAllowedStep &&
    (pathname.startsWith('/login') ||
      pathname.startsWith('/register') ||
      pathname.startsWith('/recovery'))
  ) {
    return NextResponse.redirect(new URL('/inicio', request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Excluye TODO el árbol /_next/* (chunks, HMR, data, prefetch) y assets
  // estáticos comunes. Antes solo se excluían static+image, así que cada
  // chunk JS/HMR pagaba el ciclo middleware en dev. Ver TV-567.
  matcher: [
    '/((?!_next/|favicon.ico|mockServiceWorker.js|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|map|woff2?|ttf)).*)',
  ],
};
