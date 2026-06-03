import { negotiateLocale } from '@/lib/i18n/negotiate';
import { type NextRequest, NextResponse } from 'next/server';

// Middleware: prefijo de locale obligatorio + mock auth.
//
// LOCALE (TV-468): toda URL pública lleva /<locale>/ delante (/es/, /en/, …).
//   - URL sin locale            → redirect 307 al locale negociado (idioma del
//                                  navegador es/ca → es, otro → en; cookie de
//                                  preferencia gana). Ver lib/i18n/negotiate.ts.
//   - /<locale>/<path> válido   → rewrite interno a /<path> (la ruta física no
//                                  se mueve) + cookie tv_locale + header x-tv-locale.
//                                  La URL con prefijo predomina: no se negocia.
// MVP: solo `es` tiene contenido real; el resto comparte estructura (TV-472).
//
// AUTH: la lógica de sesión mock opera sobre el path SIN locale; los redirects
// de auth re-añaden el prefijo de locale.
//
// Rutas públicas (sin locale): /, /login, /register, /recovery, /legal, /pricing,
//   /features, /faq, /empresa, /contact, /soporte, /blog, /casos, /press, /carreras, /siku
// Protegidas: /inicio, /feed, /mensajes, /planning, /monitoring, /social-training,
//   /negocio, /train-link/*, /marketplace, /settings, /perfil
// Admin: app separada (apps/backoffice/).

const SUPPORTED_LOCALES = ['es', 'en', 'ca', 'fr', 'de', 'it', 'pt'] as const;
const LOCALE_COOKIE = 'tv_locale';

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

function localeFromPathname(pathname: string): string | null {
  const seg = pathname.split('/')[1];
  return seg && (SUPPORTED_LOCALES as readonly string[]).includes(seg) ? seg : null;
}

function applyAlias(path: string): string {
  for (const [from, to] of Object.entries(ALIAS_REDIRECTS_301)) {
    if (path === from || path.startsWith(`${from}/`)) {
      return path.replace(from, to);
    }
  }
  return path;
}

const COOKIE_BASE = {
  path: '/',
  sameSite: 'lax' as const,
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
};

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Infra y assets: nunca tocar.
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.startsWith('/bff') ||
    pathname.includes('.')
  ) {
    return NextResponse.next();
  }

  const locale = localeFromPathname(pathname);

  // 1. Sin prefijo de locale → negociar idioma y redirigir a /<locale>/<path>.
  //    La URL nunca llega aquí con locale, así que la negociación (cookie >
  //    Accept-Language > default) solo decide el punto de entrada. Cuando la
  //    URL ya trae prefijo, predomina la URL (rama 2, no se negocia).
  if (!locale) {
    const negotiated = negotiateLocale(
      request.headers.get('accept-language'),
      request.cookies.get(LOCALE_COOKIE)?.value,
    );
    const aliased = applyAlias(pathname);
    const target = aliased === '/' ? '' : aliased;
    const url = new URL(`/${negotiated}${target}`, request.url);
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url, 307);
  }

  // 2. Con locale: trabajar sobre el path sin el prefijo.
  const restPath = pathname.slice(`/${locale}`.length) || '/';

  // 2a. Alias 301 sobre el path sin locale.
  const aliasedRest = applyAlias(restPath);
  if (aliasedRest !== restPath) {
    const url = new URL(`/${locale}${aliasedRest}`, request.url);
    url.search = request.nextUrl.search;
    return NextResponse.redirect(url, 301);
  }

  // Helpers que preservan el locale y propagan cookie + header.
  const localeRedirect = (toRest: string, init?: number) => {
    const url = new URL(`/${locale}${toRest === '/' ? '' : toRest}`, request.url);
    return NextResponse.redirect(url, init);
  };
  const localeRewrite = () => {
    const url = request.nextUrl.clone();
    url.pathname = restPath;
    // Propaga el locale al servidor vía REQUEST header: el layout root lo lee
    // con headers() para fijar <html lang> y el locale inicial del provider en
    // SSR (sin esto, la ruta reescrita pierde el locale y el server no lo sabe).
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set('x-tv-locale', locale);
    const res = NextResponse.rewrite(url, { request: { headers: requestHeaders } });
    res.cookies.set(LOCALE_COOKIE, locale, {
      path: '/',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 365,
    });
    return res;
  };

  const authCookie = request.cookies.get(AUTH_COOKIE)?.value;
  // En producción NUNCA auto-loguear vía mock cookie (solo dev/staging).
  const defaultAuth =
    process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_MOCK_AUTH_DEFAULT === 'true';
  const fromLogout = request.nextUrl.searchParams.get('logout') === '1';

  // Primera visita: sembrar cookie de auth y servir (o saltar a /inicio en dev).
  if (authCookie === undefined) {
    if (restPath === '/' && defaultAuth && !fromLogout) {
      const res = localeRedirect('/inicio');
      res.cookies.set(AUTH_COOKIE, String(defaultAuth), COOKIE_BASE);
      return res;
    }
    const res = localeRewrite();
    res.cookies.set(AUTH_COOKIE, String(fromLogout ? false : defaultAuth), COOKIE_BASE);
    return res;
  }

  const isAuth = authCookie === 'true';
  const isPublicPage =
    restPath === '/' || PUBLIC_PREFIXES.some((p) => restPath === p || restPath.startsWith(`${p}/`));

  if (isAuth && restPath === '/') {
    return localeRedirect('/inicio');
  }

  if (!isAuth && !isPublicPage) {
    const url = new URL(`/${locale}/login`, request.url);
    url.searchParams.set('from', `/${locale}${restPath}`);
    return NextResponse.redirect(url);
  }

  const isPostAuthAllowedStep =
    restPath === '/register/welcome' ||
    restPath === '/register/sso' ||
    restPath === '/login/sso' ||
    restPath.startsWith('/onboarding');
  if (
    isAuth &&
    !isPostAuthAllowedStep &&
    (restPath.startsWith('/login') ||
      restPath.startsWith('/register') ||
      restPath.startsWith('/recovery'))
  ) {
    return localeRedirect('/inicio');
  }

  return localeRewrite();
}

export const config = {
  // Excluye TODO el árbol /_next/* (chunks, HMR, data, prefetch) y assets
  // estáticos comunes. Ver TV-567.
  matcher: [
    '/((?!_next/|favicon.ico|mockServiceWorker.js|.*.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|map|woff2?|ttf)).*)',
  ],
};
