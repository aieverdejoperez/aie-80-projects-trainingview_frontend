import { DEFAULT_LOCALE, type Locale, isLocale } from './locales';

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
      return { code: (code ?? '').trim().toLowerCase(), q: Number.isNaN(q) ? 0 : q };
    })
    .filter((x) => x.code.length > 0)
    .sort((a, b) => b.q - a.q)
    .map((x) => x.code);
}

// Mapea el idioma de mayor preferencia del navegador a un locale con contenido.
// es/ca → es; cualquier otro idioma reconocible → en. Sin cabecera → default.
export function localeFromAcceptLanguage(header: string | null | undefined): Locale {
  const top = parseAcceptLanguage(header)[0];
  if (!top) return DEFAULT_LOCALE;
  const base = top.split('-')[0];
  return base === 'es' || base === 'ca' ? 'es' : 'en';
}

// Negocia el locale para una redirección desde una URL sin prefijo.
// La cookie de preferencia (si es un locale válido) gana sobre el navegador.
export function negotiateLocale(
  acceptLanguage: string | null | undefined,
  cookieLocale: string | null | undefined,
): Locale {
  if (isLocale(cookieLocale)) return cookieLocale;
  return localeFromAcceptLanguage(acceptLanguage);
}
