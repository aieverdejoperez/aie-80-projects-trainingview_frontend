// i18n — locale registry. SSoT para idiomas soportados por TrainingView.
// Cookie persistente `tv_locale`; default `es`. Add-ons llegarán post-MVP.

export const SUPPORTED_LOCALES = ['es', 'en', 'ca', 'fr', 'de', 'it', 'pt'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'es';
export const LOCALE_COOKIE = 'tv_locale';

// LOCALES HABILITADOS (TV-472) — subconjunto de SUPPORTED con copy real publicado.
//
// Dos conceptos distintos a propósito:
//   - SUPPORTED_LOCALES: whitelist ESTRUCTURAL. Cualquier prefijo fuera de esta
//     lista es un locale inválido → 404 anti-hack (TV-470).
//   - ENABLED_LOCALES:   subconjunto con CONTENIDO disponible. Un locale soportado
//     pero no habilitado (p.ej. /fr/ en MVP) existe en la estructura pero todavía
//     no tiene copy traducido → 404 hasta que el pipeline i18n lo complete (TV-472).
//
// Gate por env var `NEXT_PUBLIC_ENABLED_LOCALES` (lista por comas). En MVP solo
// `es`; se amplía (`"es,en"`, …) según el pipeline IA va publicando diccionarios.
// Vacío/ausente → cae a [DEFAULT_LOCALE] para no dejar el sitio sin ningún locale.
function parseEnabledLocales(raw: string | undefined): readonly Locale[] {
  const fromEnv = (raw ?? '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is Locale => isLocale(s));
  const unique = [...new Set(fromEnv)];
  return unique.length > 0 ? unique : [DEFAULT_LOCALE];
}

export const ENABLED_LOCALES: readonly Locale[] = parseEnabledLocales(
  process.env.NEXT_PUBLIC_ENABLED_LOCALES,
);

// ¿El locale tiene contenido publicado y debe resolver (no 404)?
export function isEnabledLocale(value: string | undefined | null): value is Locale {
  return !!value && (ENABLED_LOCALES as readonly string[]).includes(value);
}

export const LOCALE_LABELS: Record<Locale, { code: string; native: string; flag: string }> = {
  es: { code: 'ES', native: 'Español', flag: '🇪🇸' },
  en: { code: 'EN', native: 'English', flag: '🇬🇧' },
  ca: { code: 'CA', native: 'Català', flag: '🇪🇸' },
  fr: { code: 'FR', native: 'Français', flag: '🇫🇷' },
  de: { code: 'DE', native: 'Deutsch', flag: '🇩🇪' },
  it: { code: 'IT', native: 'Italiano', flag: '🇮🇹' },
  pt: { code: 'PT', native: 'Português', flag: '🇵🇹' },
};

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}
