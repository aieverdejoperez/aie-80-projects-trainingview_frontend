'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import { type Locale, SUPPORTED_LOCALES } from './locales';
import { useLocaleValue } from './provider';

// Construye un href con el prefijo de locale. El middleware (TV-468) redirige
// cualquier URL sin prefijo a /es/, así que un href sin prefijo igualmente
// funciona — pero pagaría un redirect extra en cada navegación. Usar este
// helper en links internos evita ese salto.
//
//   localizedHref('/season', 'es')  →  '/es/season'
//   localizedHref('/', 'en')          →  '/en'
//   localizedHref('/es/season', 'es') →  '/es/season'
export function localizedHref(path: string, locale: Locale): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  for (const loc of SUPPORTED_LOCALES) {
    if (clean === `/${loc}` || clean.startsWith(`/${loc}/`)) {
      return clean;
    }
  }
  return `/${locale}${clean === '/' ? '' : clean}`;
}

// Hook que liga localizedHref al locale activo de la URL.
//   const lhref = useLocalizedHref();
//   <Link href={lhref('/register')}>…</Link>
export function useLocalizedHref(): (path: string) => string {
  const locale = useLocaleValue();
  return useCallback((path: string) => localizedHref(path, locale), [locale]);
}

// Router que antepone el prefijo de locale a push/replace con rutas internas.
// Drop-in de useRouter para navegación imperativa sin redirect extra. TV-468.
//   const router = useLocalizedRouter();
//   router.push('/inicio');   // → /es/inicio (locale activo)
//
// IMPORTANT: useRouter() in Next.js 15 returns a NEW object on every render.
// If we passed it directly to useMemo deps, the memoized wrapper would change
// every render too — and any useEffect([router]) would fire every render,
// causing "Maximum update depth exceeded" infinite loops when the effect calls
// router.push/replace (which triggers a re-render → new router → effect fires
// again → ∞). We use useRef to keep a stable reference to the latest router
// and locale, and return a SINGLE memoized object that never changes identity.
export function useLocalizedRouter() {
  const router = useRouter();
  const locale = useLocaleValue();

  // Always keep the latest router and locale in refs so the stable callbacks
  // created below always call the current router/locale without needing to
  // change identity.
  const routerRef = useRef(router);
  const localeRef = useRef(locale);
  useEffect(() => {
    routerRef.current = router;
    localeRef.current = locale;
  });

  // Stable object created once (empty deps) — never changes reference.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => {
    const loc = (path: string) =>
      path.startsWith('/') && !path.startsWith('//')
        ? localizedHref(path, localeRef.current)
        : path;
    return {
      back: () => routerRef.current.back(),
      forward: () => routerRef.current.forward(),
      refresh: () => routerRef.current.refresh(),
      push: (href: string, options?: Parameters<typeof router.push>[1]) =>
        routerRef.current.push(loc(href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        routerRef.current.replace(loc(href), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) =>
        routerRef.current.prefetch(loc(href), options),
    };
  }, []);
}
