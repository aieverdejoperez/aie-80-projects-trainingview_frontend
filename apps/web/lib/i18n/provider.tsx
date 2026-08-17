'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale, isLocale } from './locales';

type LocaleContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

// La URL es la fuente de verdad del locale (TV-468): el middleware garantiza
// que toda ruta lleva /<locale>/ delante. El primer segmento del pathname es
// el locale activo. Devuelve null si no hay prefijo (caso SSR con rewrite,
// donde la ruta interna ya no lleva el locale — ahí se usa `initial`).
function localeFromPathname(pathname: string): Locale | null {
  const seg = pathname.split('/')[1];
  return isLocale(seg) ? seg : null;
}

function writeCookieLocale(next: Locale) {
  if (typeof document === 'undefined') return;
  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${oneYear}; SameSite=Lax`;
}

export function LocaleProvider({ children, initial }: { children: ReactNode; initial?: string }) {
  const pathname = usePathname();
  // Cliente: el locale sale del prefijo de la URL del navegador. SSR (rewrite):
  // la ruta interna no lleva prefijo → usa `initial` (del header en el layout).
  const fallback = isLocale(initial) ? initial : DEFAULT_LOCALE;
  const locale = localeFromPathname(pathname ?? '/') ?? fallback;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    writeCookieLocale(locale);
  }, [locale]);

  // Cambiar de idioma = navegar a la misma página con el prefijo de locale
  // distinto. Recarga dura para que el middleware reevalúe (rewrite) limpio.
  const setLocale = useCallback(
    (next: Locale) => {
      writeCookieLocale(next);
      if (typeof window === 'undefined') return;
      const current = pathname ?? '/';
      const rest = isLocale(current.split('/')[1])
        ? current.slice(`/${current.split('/')[1]}`.length) || '/'
        : current;
      window.location.assign(`/${next}${rest === '/' ? '' : rest}`);
    },
    [pathname],
  );

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within <LocaleProvider>');
  return ctx;
}

// Variante tolerante: devuelve el locale activo o el default si no hay provider.
// La usan los helpers de navegación (Link, useLocalizedRouter) para no crashear
// fuera del provider — p. ej. en tests de componentes que renderizan views sin
// el árbol completo. Sin provider degrada a DEFAULT_LOCALE (no lanza).
export function useLocaleValue(): Locale {
  return useContext(LocaleContext)?.locale ?? DEFAULT_LOCALE;
}

export function useDict<T>(dictionaries: Record<Locale, T>): T {
  // Las vistas también se prueban de forma aislada, sin montar el provider completo.
  // En ese caso usamos el locale por defecto, igual que useLocaleValue().
  const locale = useContext(LocaleContext)?.locale ?? DEFAULT_LOCALE;
  return dictionaries[locale];
}
