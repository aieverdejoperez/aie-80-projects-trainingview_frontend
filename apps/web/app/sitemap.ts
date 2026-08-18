import { DEFAULT_LOCALE, type Locale, SUPPORTED_LOCALES } from '@/lib/i18n/locales';
import { withLocale } from '@/lib/routes/gen';
import { SITEMAP_ENTRIES } from '@/lib/routes/sitemap.gen';
import type { MetadataRoute } from 'next';

// app/sitemap.ts (TV-562) — sitemap.xml nativo de Next 15.
//
// Fuente única: SITEMAP_ENTRIES (lib/routes/sitemap.gen.ts, auto-generado desde el
// registry de rutas — solo páginas con meta.sitemap: true). NO listar rutas a mano aquí:
// se declaran en lib/routes/config.ts + `npm run routes:gen`.
//
// localePrefix = 'always' → toda URL pública es /{locale}/path. Por cada página se emite
// una entrada canónica (locale por defecto) con alternates.languages (hreflang) para los
// 7 locales + x-default, como pide Google para sitios multi-idioma.
//
// Base URL: se lee directo de process.env con fallback dev. Esta ruta se colecta en
// `next build`; importar el `env` validado (lib/env.ts) dispararía su superRefine de
// producción en build-time (sin env prod completo) y rompería la colección. La base
// del sitio tiene default seguro, así que el acceso directo aquí es la excepción correcta.
const BASE = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3100').replace(/\/$/, '');

function absUrl(path: string, locale: Locale): string {
  return `${BASE}${withLocale(path, locale)}`;
}

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();

  return SITEMAP_ENTRIES.map((entry) => {
    const languages: Record<string, string> = {};
    for (const locale of SUPPORTED_LOCALES) {
      languages[locale] = absUrl(entry.path, locale);
    }
    languages['x-default'] = absUrl(entry.path, DEFAULT_LOCALE);

    return {
      url: absUrl(entry.path, DEFAULT_LOCALE),
      lastModified,
      changeFrequency: entry.changeFreq,
      priority: entry.priority,
      alternates: { languages },
    };
  });
}
