// shared/i18n — superficie pública de i18n para consumidores cross-app.
// El back-office solo necesita el LocaleProvider; el resto del módulo i18n
// (dictionaries, hooks de locale) permanece interno a la app.
export { LocaleProvider } from "@/lib/i18n/provider";
// Selector de idioma — UI compartida entre features (auth, onboarding). Vive aquí
// (shared/i18n) por ser cross-feature; antes en components/auth/ (legacy).
export { LocaleSwitcher } from "./locale-switcher";
