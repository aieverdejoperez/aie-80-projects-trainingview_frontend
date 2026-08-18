import { DEFAULT_LOCALE, ENABLED_LOCALES, type Locale, isEnabledLocale } from './locales';

// Negociación de idioma para entradas SIN prefijo de locale (la raíz / y
// cualquier ruta sin /<locale>/). TV-468.
//
// Regla de producto (Carles, 2026-06-03):
//   - idioma del navegador español o catalán → es
//   - cualquier otro idioma                   → en
//   - si la URL ya trae locale, NO se negocia: predomina la URL (se gestiona
//     en el middleware, no aquí).
//
// Prioridad: preferencia previa explícita (cookie tv_locale, fijada al navegar
// o elegir idioma) > Accept-Language del navegador > default del proyecto.

// Parsea la cabecera Accept-Language a una lista de códigos ordenada por
// calidad (q) descendente. "es-ES,es;q=0.9,en;q=0.8" → ["es-ES","es","en"].
export function parseAcceptLanguage(header: string | null | undefined): string[] {
  if (!header) return [];
  return header
    .split(',')
    .map((part) => {
      const [code, qPart] = part.trim().split(';q=');
      const q = qPart ? Number.parseFloat(qPart) : 1;
      return {
        code: (code ?? '').trim().toLowerCase(),
        q: Number.isNaN(q) ? 0 : q,
      };
    })
    .filter((x) => x.code.length > 0)
    .sort((a, b) => b.q - a.q)
    .map((x) => x.code);
}

// Clampa cualquier locale al conjunto HABILITADO (TV-472). Una redirección
// nunca debe apuntar a un locale que luego va a 404 (p.ej. /fr/ en MVP): si el
// candidato no está habilitado, cae al default (que siempre está habilitado).
function clampToEnabled(candidate: Locale): Locale {
  return isEnabledLocale(candidate) ? candidate : DEFAULT_LOCALE;
}

// Mapea el idioma de mayor preferencia del navegador a un locale con contenido.
// es/ca → es; cualquier otro idioma reconocible → en. Sin cabecera → default.
// El resultado se clampa a ENABLED_LOCALES: si el preferido (en) no está
// habilitado en este entorno, se sirve el default en lugar de un 404.
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  const top = parseAcceptLanguage(header)[0];
  if (!top) return DEFAULT_LOCALE;
  const base = top.split('-')[0];
  const preferred: Locale = base === 'es' || base === 'ca' ? 'es' : 'en';
  return clampToEnabled(preferred);
}

// Negocia el locale para una redirección desde una URL sin prefijo.
// La cookie de preferencia gana sobre el navegador, pero SOLO si el locale que
// guarda está habilitado (TV-472): una cookie con un locale soportado pero sin
// copy (fr en MVP) no debe llevar a una redirección que acabe en 404.
export function negotiateLocale(
  acceptLanguage: string | null | undefined,
  cookieLocale: string | null | undefined,
): Locale {
  if (isEnabledLocale(cookieLocale)) return cookieLocale;
  return localeFromAcceptLanguage(acceptLanguage);
}

export { ENABLED_LOCALES };
