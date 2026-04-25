// i18n — locale registry. SSoT para idiomas soportados por TrainingView.
// Cookie persistente `tv_locale`; default `es`. Add-ons llegarán post-MVP.

export const SUPPORTED_LOCALES = ['es', 'en', 'ca', 'fr', 'de', 'it', 'pt'] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'es';
export const LOCALE_COOKIE = 'tv_locale';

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
