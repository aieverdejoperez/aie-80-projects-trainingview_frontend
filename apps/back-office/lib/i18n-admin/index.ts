// i18n del back-office — superficie pública. Sistema PROPIO, independiente del
// app principal (apps/web/lib/i18n). No importar el provider ni los diccionarios
// del app: el del back-office vive aquí.

export {
  SUPPORTED_LOCALES,
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_LABELS,
  isLocale,
  type Locale,
} from './locales';
export { LocaleProvider, useLocale, useLocaleValue, useDict } from './provider';
export { navDict, type NavDict } from './dictionaries/nav';
export { commonDict, type CommonDict } from './dictionaries/common';
export {
  sportsCatalogDict,
  type SportsCatalogDict,
} from './dictionaries/sports-catalog';
