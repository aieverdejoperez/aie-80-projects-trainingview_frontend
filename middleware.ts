import { type NextRequest, NextResponse } from 'next/server';

// Mock auth middleware for the public app.
//
// Public routes:
//   /, /login, /register, /recovery, /legal, /pricing, /empresa,
//   /contact, /soporte, /blog, /casos, /press, /carreras, /siku
//
// Protected:
//   /inicio, /feed, /mensajes, /planning, /monitoring, /social-training,
//   /negocio, /train-link/*, /marketplace, /settings, /perfil
//
// Admin is handled by the separate backoffice app in apps/backoffice/.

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
// 301 alias: PRD §21 usa `/help` mientras CLAUDE.md y frontend usan `/soporte`.
// Resolución 2026-04-25: `/soporte` canónica, `/help/*` redirect 301 a `/soporte/*`.
const ALIAS_REDIRECTS_301: Record<string, string> = {
  '/help': '/soporte',
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.includes('.')) {
    return NextResponse.next();
  }

  for (const [from, to] of Object.entries(ALIAS_REDIRECTS_301)) {
    if (pathname === from || pathname.startsWith(`${from}/`)) {
      const target = pathname.replace(from, to);
      const url = new URL(target, request.url);
      url.search = request.nextUrl.search;
      return NextResponse.redirect(url, 301);
    }
  }

  const authCookie = request.cookies.get(AUTH_COOKIE)?.value;
  // En producción NUNCA auto-loguear vía mock cookie. La env var solo aplica en dev/staging
  // — sin esto, un visitante anónimo en prod salta directo a /inicio (regresión 2026-06-02).
  const defaultAuth =
    process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_MOCK_AUTH_DEFAULT === 'true';
  const fromLogout = request.nextUrl.searchParams.get('logout') === '1';

  if (authCookie === undefined) {
    const response =
      pathname === '/' && defaultAuth && !fromLogout
        ? NextResponse.redirect(new URL('/inicio', request.url))
        : NextResponse.next();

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

  if (isAuth && pathname === '/') {
    return NextResponse.redirect(new URL('/inicio', request.url));
  }

  if (!isAuth && !isPublicPage) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('from', pathname);
    return NextResponse.redirect(loginUrl);
  }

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
    '/((?!_next/|favicon.ico|mockServiceWorker.js|.*.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|map|woff2?|ttf)).*)',
  ],
};
