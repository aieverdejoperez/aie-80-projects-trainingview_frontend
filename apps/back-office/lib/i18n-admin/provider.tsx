'use client';

import { type ReactNode, createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale, isLocale } from './locales';

// Provider i18n del BACK-OFFICE — sistema propio, independiente del app principal.
// Espeja la API del provider del app (mismos nombres de export: LocaleProvider,
// useLocale, useLocaleValue, useDict) pero sobre los locales del back-office.
//
// El back-office lleva el locale como primer segmento de la URL (`/es/...`),
// igual que el app. La fuente de verdad del locale es el segmento de URL: el
// layout de `[locale]` lo extrae de `params`, lo valida y lo pasa como `initial`
// (fallback al DEFAULT_LOCALE). Con un único locale (`es`) esto siempre resuelve
// a `es`, pero la estructura queda lista para añadir idiomas sin tocar los call
// sites. La cookie `tv_admin_locale` queda solo como hint de preferencia.

type LocaleContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
};

const LocaleContext = createContext<LocaleContextValue | null>(null);

function writeCookieLocale(next: Locale) {
  if (typeof document === 'undefined') return;
  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${oneYear}; SameSite=Lax`;
}

export function LocaleProvider({ children, initial }: { children: ReactNode; initial?: string }) {
  // `initial` lo aporta el layout (cookie del back-office). Si no es válido o no
  // llega (SSR sin cookie), cae al DEFAULT_LOCALE. Guard SSR-safe: nunca toca
  // `document`/`window` durante el render.
  const locale = isLocale(initial) ? initial : DEFAULT_LOCALE;

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = locale;
    }
    writeCookieLocale(locale);
  }, [locale]);

  // Con un solo locale `setLocale` solo persiste la cookie y recarga. Cuando se
  // añadan idiomas, este es el único punto a ampliar (p. ej. recargar o navegar).
  const setLocale = useCallback((next: Locale) => {
    writeCookieLocale(next);
    if (typeof window === 'undefined') return;
    window.location.reload();
  }, []);

  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used within <LocaleProvider>');
  return ctx;
}

// Variante tolerante: devuelve el locale activo o el default si no hay provider.
// Útil en tests de componentes que renderizan vistas sin el árbol completo.
export function useLocaleValue(): Locale {
  return useContext(LocaleContext)?.locale ?? DEFAULT_LOCALE;
}

// Selecciona la entrada del diccionario para el locale activo. Tipado genérico
// `Record<Locale, T>` → al añadir locales no hay que tocar el call site.
export function useDict<T>(dictionaries: Record<Locale, T>): T {
  const { locale } = useLocale();
  return dictionaries[locale];
}
