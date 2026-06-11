'use client';

import { usePathname } from 'next/navigation';
import {
  type ReactNode,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { DEFAULT_LOCALE, LOCALE_COOKIE, type Locale, isLocale } from './locales';
import { fetchI18nOverrides } from './remote';

type LocaleContextValue = {
  locale: Locale;
  setLocale: (next: Locale) => void;
  // Overrides de copy editados en el apartado i18n del admin (TV-559). Mapa
  // clave-dotted → valor, para el locale activo. Vacío = solo diccionarios
  // estáticos (comportamiento por defecto). El merge lo hace useDict.
  overrides: Record<string, string>;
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

  // Híbrido (TV-559): trae del backend los overrides del admin para el locale
  // activo y los mergea sobre la base estática (useDict). Si falla, se queda con
  // los diccionarios estáticos → nunca deja la UI sin copy.
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  useEffect(() => {
    let active = true;
    fetchI18nOverrides(locale)
      .then((r) => {
        if (active) setOverrides(r.overrides);
      })
      .catch(() => {
        /* fallback silencioso a los diccionarios estáticos */
      });
    return () => {
      active = false;
    };
  }, [locale]);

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

  const value = useMemo(() => ({ locale, setLocale, overrides }), [locale, setLocale, overrides]);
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

// Aplica un valor en una ruta dotted ("topbar.no_account") clonando los nodos
// que toca (no muta el diccionario estático original).
function setPath(target: Record<string, unknown>, path: string, value: string): void {
  const keys = path.split('.');
  const leaf = keys.pop();
  if (leaf === undefined) return;
  let cur = target;
  for (const k of keys) {
    const next = cur[k];
    cur[k] =
      typeof next === 'object' && next !== null ? { ...(next as Record<string, unknown>) } : {};
    cur = cur[k] as Record<string, unknown>;
  }
  cur[leaf] = value;
}

// useDict(dict) → diccionario del locale activo (base estática, como siempre).
// useDict(dict, 'auth') → además mergea los overrides del admin cuyo prefijo es
// "auth." sobre esa base (modelo híbrido TV-559). Sin namespace o sin overrides
// para ese namespace, devuelve la base sin clonar (comportamiento idéntico al
// anterior). Para conectar un namespace al backend basta pasar su prefijo.
export function useDict<T>(dictionaries: Record<Locale, T>, namespace?: string): T {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useDict must be used within <LocaleProvider>');
  const base = dictionaries[ctx.locale];
  const { overrides } = ctx;
  return useMemo(() => {
    if (!namespace) return base;
    const prefix = `${namespace}.`;
    const keys = Object.keys(overrides).filter((k) => k.startsWith(prefix));
    if (keys.length === 0) return base;
    const clone = JSON.parse(JSON.stringify(base)) as T;
    for (const k of keys) {
      const v = overrides[k];
      if (v !== undefined) setPath(clone as Record<string, unknown>, k.slice(prefix.length), v);
    }
    return clone;
  }, [base, namespace, overrides]);
}
