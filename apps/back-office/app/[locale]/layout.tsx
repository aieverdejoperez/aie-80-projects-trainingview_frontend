import { DEFAULT_LOCALE, SUPPORTED_LOCALES, isLocale } from '@/lib/i18n-admin/locales';
import { LocaleProvider } from '@/lib/i18n-admin/provider';
import type { ReactNode } from 'react';

// Layout de LOCALE — raíz del segmento `[locale]`. El locale viene de la URL
// (`/es/...`), no de cookie: este layout lo extrae de `params`, lo valida con
// `isLocale` (fallback al DEFAULT_LOCALE) y lo inyecta en el `LocaleProvider`
// para todo el árbol. El root layout (`app/layout.tsx`) se queda con
// html/body/fuentes/Providers; el LocaleProvider vive AQUÍ porque ahora la SSoT
// del idioma es el segmento de URL.

// Prerender de los locales soportados (hoy solo `es`).
export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const resolved = isLocale(locale) ? locale : DEFAULT_LOCALE;
  return <LocaleProvider initial={resolved}>{children}</LocaleProvider>;
}
