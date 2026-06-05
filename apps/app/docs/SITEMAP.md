# Sitemap & robots — criterio y operativa

> Cómo se decide qué URLs son públicas, cómo se generan `sitemap.xml` y `robots.txt`, y
> cómo el gate de CI mantiene la coherencia. Tickets: TV-561 (locale prefix), TV-562
> (sitemap), TV-563 (robots), TV-564 (audit).

## 1. Qué entra al sitemap y qué NO

| Categoría | ¿En sitemap? | Por qué |
|---|---|---|
| Páginas públicas de marketing (`app/(landing)/…`) | ✅ Sí | Contenido indexable. Cada una declara `meta.sitemap: true` en el registry. |
| Legal (`/legal/*`) | ✅ Sí | Público, indexable (priority baja). |
| Auth (`app/(auth)/…`: login, register, recovery…) | ❌ No | Flujos, no contenido. Un crawler sin sesión no aporta valor SEO ahí. |
| Producto autenticado (`app/(app)/…`: home, planning, settings…) | ❌ No | Tras login. Se ocultan con `noindex` a nivel de página, **no** se listan. |
| Onboarding (`app/(onboarding)/…`) | ❌ No | Privado. |
| **Backend / Admin / API .NET** | ❌ **NUNCA** | **Directiva de seguridad**: el backend y el back-office quedan SIEMPRE ocultos en ficheros públicos. Nadie debe deducir su existencia. No se listan ni en sitemap ni en `robots.txt` (listar un path lo anuncia). Además viven en otros dominios/apps. |

**Regla de oro:** la pertenencia al sitemap se decide en el **registry** (`lib/routes/config.ts`)
con el flag `meta.sitemap`, NO a mano en `app/sitemap.ts`.

## 2. Añadir una ruta pública nueva (paso a paso)

1. Declara la ruta en `lib/routes/config.ts` bajo el grupo `landing`, con `meta.sitemap: true`
   (y opcional `meta.sitemapPriority` / `meta.sitemapChangeFreq`).
2. Regenera los artefactos: `npm run routes:gen` → actualiza `lib/routes/sitemap.gen.ts`,
   `routes.json` y `gen.ts`.
3. Crea la página real en `app/(landing)/<ruta>/page.tsx`. **Debe existir**: una entrada de
   sitemap sin página daría 404 al crawler (el audit lo bloquea — ver §4).
4. Verifica: `npm run sitemap:audit` (verde) y `npm run build` (genera `/sitemap.xml`).

## 3. Estructura de `app/sitemap.ts`

`MetadataRoute.Sitemap` nativo de Next 15. **No lista rutas a mano**: importa
`SITEMAP_ENTRIES` (auto-generado en `lib/routes/sitemap.gen.ts` desde el registry).

- `localePrefix: 'always'` → toda URL pública es `/{locale}/path`.
- Por página emite **1 entrada canónica** (locale por defecto `es`) con
  `alternates.languages` (hreflang) para los locales soportados + `x-default`.
- Base URL: `process.env.NEXT_PUBLIC_SITE_URL` con fallback dev (`http://localhost:3100`).
  Acceso directo a `process.env` **a propósito**: esta ruta se colecta en `next build` e
  importar el `env` validado (`lib/env.ts`) dispararía su `superRefine` de producción en
  build-time, rompiendo la colección. En staging/prod inyectar el dominio real.

## 4. El gate: `scripts/sitemap-audit.mjs`

Corre con `npm run sitemap:audit` (también dentro de `audit:all` y como step en CI).
Detecta dos incoherencias y falla con exit 1:

- **ORPHAN** — hay `page.tsx` pública en `(landing)` que **no** está en el sitemap
  (no se indexaría). Fix: declara `meta.sitemap` en el registry + `routes:gen`.
- **STALE** — el sitemap declara una ruta **sin** `page.tsx` (404 al crawler). Fix: crea la
  página, o quita `meta.sitemap` del registry hasta que exista.

Rutas dinámicas (`[slug]`) se ignoran (no son entradas estáticas). No hay mecanismo de
"silenciado" — si algo aparece, o falta la página o sobra la entrada; ambos son bugs reales.

> Nota: el script asume la estructura actual (grupo `(landing)`). Cuando aterrice TV-592
> (`app/[locale]/`), actualizar el glob base del script.

## 5. hreflang y locales

Los locales salen de `lib/i18n/locales.ts` (`SUPPORTED_LOCALES`, `DEFAULT_LOCALE`). Para
**añadir un locale**: amplía `SUPPORTED_LOCALES` ahí; el sitemap añade su `hreflang`
automáticamente (no hay que tocar `sitemap.ts`). `x-default` apunta siempre a `DEFAULT_LOCALE`.

## 6. priority + changeFrequency

Vienen del registry por página (`meta.sitemapPriority`, `meta.sitemapChangeFreq`), no se
hardcodean en `sitemap.ts`. Convención: landing principal `priority 1.0`, marketing
`0.9 / monthly`, legal `0.5 / yearly`.

## 7. `robots.txt` (`app/robots.ts`)

`Allow: /` público + pointer al `sitemap.xml`. **No enumera** `/admin`, backoffice ni la API
.NET (directiva §1: listarlos los anunciaría). Único `Disallow: /api/` (ruta universal de
Next, hygiene anti-indexado, no señala el backend real).
