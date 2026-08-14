'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useMemo } from 'react';
import type { Locale } from './locales';
import { useLocaleValue } from './provider';

// Construye un href con el prefijo de locale. El middleware (TV-468) redirige
// cualquier URL sin prefijo a /es/, así que un href sin prefijo igualmente
// funciona — pero pagaría un redirect extra en cada navegación. Usar este
// helper en links internos evita ese salto.
//
//   localizedHref('/season', 'es')  →  '/es/season'
//   localizedHref('/', 'en')          →  '/en'
export function localizedHref(path: string, locale: Locale): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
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
export function useLocalizedRouter() {
  const router = useRouter();
  const locale = useLocaleValue();
  return useMemo(() => {
    const loc = (path: string) =>
      path.startsWith('/') && !path.startsWith('//') ? localizedHref(path, locale) : path;
    return {
      back: router.back,
      forward: router.forward,
      refresh: router.refresh,
      push: (href: string, options?: Parameters<typeof router.push>[1]) =>
        router.push(loc(href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) =>
        router.replace(loc(href), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) =>
        router.prefetch(loc(href), options),
    };
  }, [router, locale]);
}
