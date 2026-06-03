'use client';

import { useCallback } from 'react';
import type { Locale } from './locales';
import { useLocale } from './provider';

// Construye un href con el prefijo de locale. El middleware (TV-468) redirige
// cualquier URL sin prefijo a /es/, así que un href sin prefijo igualmente
// funciona — pero pagaría un redirect extra en cada navegación. Usar este
// helper en links internos evita ese salto.
//
//   localizedHref('/planning', 'es')  →  '/es/planning'
//   localizedHref('/', 'en')          →  '/en'
export function localizedHref(path: string, locale: Locale): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `/${locale}${clean === '/' ? '' : clean}`;
}

// Hook que liga localizedHref al locale activo de la URL.
//   const lhref = useLocalizedHref();
//   <Link href={lhref('/register')}>…</Link>
export function useLocalizedHref(): (path: string) => string {
  const { locale } = useLocale();
  return useCallback((path: string) => localizedHref(path, locale), [locale]);
}
