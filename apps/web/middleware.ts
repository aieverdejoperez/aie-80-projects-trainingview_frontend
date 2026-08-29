import { negotiateLocale } from '@/lib/i18n/negotiate';
import { AUTH_PATHS, PROTECTED_PATHS, ROUTES } from '@/lib/routes/gen';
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
// MATCHERS (routing-002): las listas de paths NO se hardcodean aquí. Vienen del
// registro (lib/routes/config.ts → gen.ts):
//   - PROTECTED_PATHS → requieren sesión (meta.requiresAuth). Denylist: lo que
//                       no está aquí es público (landing, auth, legal, root).
//   - AUTH_PATHS      → páginas de login/sign-up/recovery; si ya hay sesión se
//                       redirige a Home (salvo pasos post-auth permitidos).
// Slugs en inglés bajo /auth/ (ver docs/adrs/routing-002-url-conventions.md).
// `/logout` es infra (route handler), no figura en ninguna lista a propósito.

const SUPPORTED_LOCALES = ['es', 'en', 'ca', 'fr', 'de', 'it', 'pt'] as const;
const LOCALE_COOKIE = 'tv_locale';

// LOCALES HABILITADOS (TV-472): subconjunto de SUPPORTED con copy publicado. Un
// prefijo soportado pero NO habilitado (p.ej. /fr/ en MVP) devuelve 404 hasta que
// tenga traducción. Gate por env var `NEXT_PUBLIC_ENABLED_LOCALES` (lista por
// comas, inlined en build); vacío → solo el default `es`. Distinto de la
// whitelist estructural SUPPORTED, cuyos no-miembros son 404 anti-hack (TV-470).
const ENABLED_LOCALES: readonly string[] = (() => {
  const fromEnv = (process.env.NEXT_PUBLIC_ENABLED_LOCALES ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => (SUPPORTED_LOCALES as readonly string[]).includes(s));
  const unique = [...new Set(fromEnv)];
  return unique.length > 0 ? unique : ['es'];
})();

// Matchers derivados del registro (path sin locale). Denylist de protección.
const isProtectedPath = (p: string) =>
  PROTECTED_PATHS.some((r) => p === r || p.startsWith(`${r}/`));
const isAuthPath = (p: string) => AUTH_PATHS.some((r) => p === r || p.startsWith(`${r}/`));

// Marca de sesión que gobierna el routing (no la autorización — esa va en cada
// llamada API con el Bearer token). Antes `tv_mock_auth` (gate de la época
// mock); renombrada al conectar el login real.
const AUTH_COOKIE = 'tv_session';
// 301 alias: PRD §21 usa `/help` mientras el producto usa `/support` (slug EN,
// routing-002). Resolución: `/support` canónica, `/help/*` redirect 301.
// NOTA: no se mantiene un mapa de aliases ES→EN legacy porque las URLs en
// español nunca fueron públicas (app pre-launch, solo staging) y el guard
// `boundaries:audit` garantiza que ningún link interno quede hardcodeado.
const ALIAS_REDIRECTS_301: Record<string, string> = {
  '/help': ROUTES.landing.support(),
  '/login': ROUTES.auth.login(),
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
  // httpOnly:false A PROPÓSITO. `tv_session` es solo una PISTA DE ROUTING que el
  // login del cliente debe poder activar (`setSessionFlag` vía document.cookie);
  // con httpOnly:true el navegador ignora esa escritura y el login real no podía
  // entrar (rebote /home → /auth/login). La autorización real NO depende de esta
  // cookie: va en el Bearer token (en memoria) + validación del backend en cada
  // llamada API. Un XSS que la flipee no obtiene token ni datos. Revierte el
  // hardening de TV-543 para este gate por incompatibilidad con el login cliente.
  httpOnly: false,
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
    if (pathname === ROUTES.auth.login.sso() || pathname === ROUTES.auth.signUp.sso()) {
      const negotiated = negotiateLocale(
        request.headers.get('accept-language'),
        request.cookies.get(LOCALE_COOKIE)?.value,
      );
      const url = new URL(pathname, request.url);
      const requestHeaders = new Headers(request.headers);
      requestHeaders.set('x-tv-locale', negotiated);
      const res = NextResponse.rewrite(url, {
        request: { headers: requestHeaders },
      });
      res.cookies.set(LOCALE_COOKIE, negotiated, {
        path: '/',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365,
      });
      return res;
    }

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

  // 1-bis. Locale soportado pero NO habilitado (TV-472): la estructura existe
  //   pero no hay copy publicado (p.ej. /fr/ en MVP) → 404. Se sirve la UI de
  //   not-found reescribiendo a una ruta inexistente y forzando el status 404,
  //   sin redirigir (la URL pedida se mantiene). Los locales inválidos (fuera de
  //   SUPPORTED) ya no llegan aquí: `localeFromPathname` los trata como "sin
  //   locale" y caen en la negociación de la rama 1 (TV-470 los cubre por
  //   estructura). Este gate cubre el caso "válido pero deshabilitado".
  if (!ENABLED_LOCALES.includes(locale)) {
    const notFoundUrl = new URL(`/${locale}/_tv_locale_disabled`, request.url);
    return NextResponse.rewrite(notFoundUrl, { status: 404 });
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
    const res = NextResponse.rewrite(url, {
      request: { headers: requestHeaders },
    });
    // TV-680: Next.js 15 bug — setting cookies on a rewrite during an RSC
    // (client-side navigation) request silently breaks the client router: <Link>
    // components and router.push() stop working with zero console errors. Only
    // update the cookie when the value has actually changed (avoids setting on
    // every prefetch/navigation).
    if (request.cookies.get(LOCALE_COOKIE)?.value !== locale) {
      res.cookies.set(LOCALE_COOKIE, locale, {
        path: '/',
        sameSite: 'lax',
        maxAge: 60 * 60 * 24 * 365,
      });
    }
    return res;
  };

  const authCookie = request.cookies.get(AUTH_COOKIE)?.value;
  // En producción NUNCA auto-loguear vía mock cookie (solo dev/staging).
  const defaultAuth =
    process.env.NODE_ENV !== 'production' && process.env.NEXT_PUBLIC_MOCK_AUTH_DEFAULT === 'true';
  const fromLogout = request.nextUrl.searchParams.get('logout') === '1';

  const isAuth = authCookie === undefined ? !fromLogout && defaultAuth : authCookie === 'true';

  // Primera visita: sembrar cookie de auth y servir (o saltar a Home en dev).
  if (authCookie === undefined) {
    if (restPath === '/' && defaultAuth && !fromLogout) {
      const res = localeRedirect(ROUTES.app.home());
      res.cookies.set(AUTH_COOKIE, String(defaultAuth), COOKIE_BASE);
      return res;
    }
    if (!isAuth && isProtectedPath(restPath)) {
      const url = new URL(`/${locale}${ROUTES.auth.login()}`, request.url);
      url.searchParams.set('from', `/${locale}${restPath}`);
      const res = NextResponse.redirect(url);
      res.cookies.set(AUTH_COOKIE, 'false', COOKIE_BASE);
      return res;
    }
    const res = localeRewrite();
    res.cookies.set(AUTH_COOKIE, String(fromLogout ? false : defaultAuth), COOKIE_BASE);
    return res;
  }

  if (isAuth && restPath === '/') {
    return localeRedirect(ROUTES.app.home());
  }

  // Sin sesión + ruta protegida → al login (preservando destino en ?from).
  if (!isAuth && isProtectedPath(restPath)) {
    const url = new URL(`/${locale}${ROUTES.auth.login()}`, request.url);
    url.searchParams.set('from', `/${locale}${restPath}`);
    return NextResponse.redirect(url);
  }

  // Con sesión + página de auth → a Home, salvo pasos post-auth legítimos
  // (welcome/SSO callback de sign-up, SSO callback de login, wizard onboarding).
  const isPostAuthAllowedStep =
    restPath === ROUTES.auth.signUp.welcome() ||
    restPath === ROUTES.auth.signUp.sso() ||
    restPath === ROUTES.auth.login.sso() ||
    restPath.startsWith('/onboarding');
  if (isAuth && isAuthPath(restPath) && !isPostAuthAllowedStep) {
    return localeRedirect(ROUTES.app.home());
  }

  return localeRewrite();
}

export const config = {
  // Excluye TODO el árbol /_next/* (chunks, HMR, data, prefetch) y assets
  // estáticos comunes. Ver TV-567.
  //
  // OJO CON LOS PUNTOS. La versión anterior era:
  //
  //   .*.(?:svg|png|...|ico|css|js|map|...)
  //
  // con el punto SIN escapar y sin anclar al final, así que ese `.` casaba
  // cualquier carácter y la excepción saltaba con la subcadena suelta. Cualquier
  // URL que contuviera 'ico', 'css', 'js', 'map' o 'gif' en medio se saltaba el
  // middleware ENTERO: sin negociación de locale y sin rewrite.
  //
  // Se comió /es/blog/club-nautico-levante-caso, porque 'náutico' contiene 'ico'.
  // El enlace salía del propio hub del blog y daba 404 en beta. Y con él caía
  // cualquier slug con técnico, físico, histórico, básico, médico o mapa dentro.
  //
  // Ahora el punto va escapado y la extensión anclada con $: solo casa un fichero
  // que de verdad TERMINA en esa extensión.
  matcher: [
    '/((?!_next/|monitoring|favicon.ico$|mockServiceWorker.js$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico|css|js|map|woff2?|ttf)$).*)',
  ],
};
