// shared/i18n — superficie pública de i18n para consumidores cross-app.
// El back-office solo necesita el LocaleProvider; el resto del módulo i18n
// (dictionaries, hooks de locale) permanece interno a la app.
export { LocaleProvider } from '@/lib/i18n/provider';
