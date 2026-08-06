#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..');
const CONFIG_PATH = resolve(REPO_ROOT, 'lib/routes/config.ts');
const OUT_GEN = resolve(REPO_ROOT, 'lib/routes/gen.ts');
const OUT_JSON = resolve(REPO_ROOT, 'lib/routes/routes.json');
const OUT_SITEMAP = resolve(REPO_ROOT, 'lib/routes/sitemap.gen.ts');

const isCheck = process.argv.includes('--check');

// ----------------------------------------------------------------------------
// 1. Cargar config via tsx (TS sin compilar). Si no hay tsx, fallback a regex-parse.
// ----------------------------------------------------------------------------

function loadConfig() {
  // Estrategia: arrancar tsx en un sub-proceso para evaluar el módulo TS y
  // exportar el JSON. Cero magic; sólo necesita tsx (ya en devDeps via vitest).
  const loader = `
    import { routesConfig } from '${CONFIG_PATH.replace(/\\/g, '/')}';
    process.stdout.write(JSON.stringify(routesConfig));
  `;
  const tmp = resolve(REPO_ROOT, 'node_modules/.cache/route-gen-loader.mjs');
  // tsx ejecuta TS directo; lo invocamos via npx
  // El config sólo importa de '@/lib/i18n/locales' — para evitar resolver el alias en este
  // sub-proceso, inlineamos la dependencia: leemos el config bruto y extraemos.
  const src = readFileSync(CONFIG_PATH, 'utf8');

  // Locale list está en lib/i18n/locales.ts — los inlineamos con un regex (frágil pero
  // suficiente para Stage 1; cuando vaya a skill reusable lo movemos a tsx eval real).
  const localesSrc = readFileSync(resolve(REPO_ROOT, 'lib/i18n/locales.ts'), 'utf8');
  const localesMatch = localesSrc.match(/SUPPORTED_LOCALES = \[([^\]]+)\]/);
  const defaultMatch = localesSrc.match(/DEFAULT_LOCALE: Locale = ['"]([^'"]+)['"]/);
  if (!localesMatch || !defaultMatch) throw new Error('No pude parsear lib/i18n/locales.ts');

  const locales = localesMatch[1]
    .split(',')
    .map((s) => s.trim().replace(/['"]/g, ''))
    .filter(Boolean);
  const defaultLocale = defaultMatch[1];

  // El objeto `routesConfig` lo vamos a evaluar con `Function` después de
  // sustituir SUPPORTED_LOCALES y DEFAULT_LOCALE por literales. No carga
  // ningún otro módulo, así que es seguro.
  const cleanedSrc = src
    .replace(/^[\s\S]*?export const routesConfig = /m, 'return ')
    .replace(/\} as const satisfies RoutesConfig;[\s\S]*$/m, '}')
    .replace(/SUPPORTED_LOCALES/g, JSON.stringify(locales))
    .replace(/DEFAULT_LOCALE/g, JSON.stringify(defaultLocale));

  const config = new Function(cleanedSrc)();
  return config;
}

// ----------------------------------------------------------------------------
// 2. Walk recursivo del árbol → registro plano + tree
// ----------------------------------------------------------------------------

/**
 * Convierte un nodo en {fullPath, params, query, meta, ...} y recorre children.
 * @returns {Array<{key: string, fullPath: string, segments: string[], node: object}>}
 */
function walkPages(node, parentSegments, parentKey, acc) {
  for (const [pageKey, page] of Object.entries(node)) {
    const segments = [...parentSegments];
    if (page.path) segments.push(page.path);
    const fullKey = parentKey ? `${parentKey}.${pageKey}` : pageKey;
    acc.push({ key: fullKey, segments, page });
    if (page.children) walkPages(page.children, segments, fullKey, acc);
  }
  return acc;
}

function flattenConfig(config) {
  const flat = [];
  for (const [modKey, mod] of Object.entries(config.modules)) {
    const prefixSegments = mod.prefix ? [mod.prefix] : [];
    const pages = walkPages(mod.pages, prefixSegments, modKey, []);
    for (const p of pages) flat.push({ ...p, module: modKey, moduleMeta: mod.meta });
  }
  return flat;
}

// ----------------------------------------------------------------------------
// 3. Emit lib/routes/gen.ts
// ----------------------------------------------------------------------------

function pathTemplate(segments) {
  // segments: ['auth', 'login', '2fa'] → '/auth/login/2fa'
  // params en formato :id se preservan para builders.
  return '/' + segments.filter(Boolean).join('/');
}

function buildersTree(config, flatPages) {
  // Recorrer el config y construir un objeto JS con la misma forma que `modules.X.pages.Y.children.Z`
  // donde cada hoja es un BUILDER FUNCTION que retorna el path absoluto.
  // Locale-prefix se aplica al final via helper `withLocale(path, locale)`.
  const lines = [];
  lines.push('// ============================================================================');
  lines.push('// lib/routes/gen.ts');
  lines.push('// AUTO-GENERATED por scripts/route-gen.mjs. NO EDITAR A MANO.');
  lines.push('// Fuente: lib/routes/config.ts. Regenerar con `bun run routes:gen`.');
  lines.push('// ============================================================================');
  lines.push('');
  lines.push("import type { Locale } from '@/lib/i18n/locales';");
  lines.push('');
  lines.push('// ---------------------------------------------------------------------------');
  lines.push('// PATHS — strings sin locale prefix. El helper `withLocale` lo añade.');
  lines.push('// ---------------------------------------------------------------------------');
  lines.push('');

  // Constantes planas PATHS.* (útiles para middleware matchers + tests)
  lines.push('export const PATHS = {');
  for (const p of flatPages) {
    const path = pathTemplate(p.segments);
    lines.push(`  ${JSON.stringify(p.key)}: ${JSON.stringify(path)},`);
  }
  lines.push('} as const;');
  lines.push('');
  lines.push('export type PathKey = keyof typeof PATHS;');
  lines.push('');

  // ROUTES — árbol jerárquico con builders
  lines.push('// ---------------------------------------------------------------------------');
  lines.push('// ROUTES — árbol tipado. Hoja = builder function que retorna path absoluto.');
  lines.push('// ---------------------------------------------------------------------------');
  lines.push('');

  // Helper para path con locale opcional
  lines.push('export function withLocale(path: string, locale?: Locale): string {');
  lines.push('  if (!locale) return path;');
  lines.push("  if (path === '/') return `/${locale}`;");
  lines.push('  return `/${locale}${path}`;');
  lines.push('}');
  lines.push('');

  // Generar ROUTES como objeto literal
  lines.push('export const ROUTES = {');
  for (const [modKey, mod] of Object.entries(config.modules)) {
    const prefixSegments = mod.prefix ? [mod.prefix] : [];
    lines.push(`  ${modKey}: ${emitModuleTree(mod.pages, prefixSegments, 2)},`);
  }
  lines.push('} as const;');
  lines.push('');
  lines.push('// ---------------------------------------------------------------------------');
  lines.push('// EXTERNAL — URLs fuera del producto (docs, status, social).');
  lines.push('// ---------------------------------------------------------------------------');
  lines.push('');
  lines.push(`export const EXTERNAL = ${JSON.stringify(config.external, null, 2)} as const;`);
  lines.push('');
  lines.push('// ---------------------------------------------------------------------------');
  lines.push('// META — locale config + lista path-keys para middleware/lint.');
  lines.push('// ---------------------------------------------------------------------------');
  lines.push('');
  lines.push(`export const ROUTING_META = {`);
  lines.push(`  locales: ${JSON.stringify(config.locales)} as const,`);
  lines.push(`  defaultLocale: ${JSON.stringify(config.defaultLocale)} as const,`);
  lines.push(`  localePrefix: ${JSON.stringify(config.localePrefix)} as const,`);
  lines.push(`} as const;`);
  lines.push('');

  // Auth-protected paths (para middleware). requiresAuth puede venir a nivel
  // página o a nivel módulo (app/onboarding lo declaran en el módulo).
  const protectedPaths = flatPages
    .filter((p) => {
      if (p.page.meta?.requiresAuth === false) return false;
      return p.page.meta?.requiresAuth || p.moduleMeta?.requiresAuth;
    })
    .map((p) => pathTemplate(p.segments));
  lines.push(`/** Paths que requieren cookie auth válida (consumido por middleware). */`);
  lines.push(`export const PROTECTED_PATHS = ${JSON.stringify(protectedPaths)} as const;`);
  lines.push('');

  // Admin-only paths
  const adminPaths = flatPages
    .filter((p) => p.page.meta?.requiresRole)
    .map((p) => pathTemplate(p.segments));
  lines.push(`/** Paths que requieren rol admin (consumido por middleware). */`);
  lines.push(`export const ADMIN_PATHS = ${JSON.stringify(adminPaths)} as const;`);
  lines.push('');

  // Auth cluster paths (módulo con layout 'auth'). Públicos, pero el middleware
  // los trata especial (post-auth redirect, paso intermedio de onboarding/sso).
  const authPaths = flatPages
    .filter((p) => p.moduleMeta?.layout === 'auth')
    .map((p) => pathTemplate(p.segments));
  lines.push(`/** Paths del cluster de auth (consumido por middleware). */`);
  lines.push(`export const AUTH_PATHS = ${JSON.stringify(authPaths)} as const;`);
  lines.push('');

  return lines.join('\n');
}

function emitModuleTree(pages, parentSegments, indent) {
  const pad = ' '.repeat(indent);
  const padIn = ' '.repeat(indent + 2);
  const out = ['{'];
  for (const [key, page] of Object.entries(pages)) {
    const segments = [...parentSegments];
    if (page.path) segments.push(page.path);
    const path = pathTemplate(segments);
    const builderBody = `(locale?: Locale) => withLocale(${JSON.stringify(path)}, locale)`;

    if (page.children) {
      // Hoja con children: builder + sub-routes
      out.push(
        `${padIn}${key}: Object.assign(${builderBody}, ${emitModuleTree(page.children, segments, indent + 4)}),`,
      );
    } else {
      out.push(`${padIn}${key}: ${builderBody},`);
    }
  }
  out.push(`${pad}}`);
  return out.join('\n');
}

// ----------------------------------------------------------------------------
// 4. Emit lib/routes/routes.json — consumido por backend
// ----------------------------------------------------------------------------

function buildRoutesJson(config, flatPages) {
  return {
    generated: 'AUTO — do not edit. Source: lib/routes/config.ts',
    schemaVersion: 1,
    locales: config.locales,
    defaultLocale: config.defaultLocale,
    localePrefix: config.localePrefix,
    paths: Object.fromEntries(flatPages.map((p) => [p.key, pathTemplate(p.segments)])),
    // Slice-governance registry (ADITIVO, consumido por scripts/audit-route-slice.mjs).
    // Por cada page se emiten los campos OPCIONALES kind/slice/figmaFrame + el flag
    // routeHandler (las route-handler no son pantallas). Los campos undefined se omiten.
    pages: flatPages.map((p) => {
      const entry = {
        key: p.key,
        path: pathTemplate(p.segments),
      };
      if (p.page.kind) entry.kind = p.page.kind;
      if (p.page.slice) entry.slice = p.page.slice;
      if (p.page.meta?.figmaFrame) entry.figmaFrame = p.page.meta.figmaFrame;
      if (p.page.meta?.type === 'route-handler') entry.routeHandler = true;
      return entry;
    }),
    backendConsumers: flatPages
      .filter((p) => p.page.meta?.backendConsumers?.length)
      .map((p) => ({
        key: p.key,
        path: pathTemplate(p.segments),
        consumers: p.page.meta.backendConsumers,
      })),
    external: config.external,
  };
}

// ----------------------------------------------------------------------------
// 5. Emit sitemap data
// ----------------------------------------------------------------------------

function buildSitemap(config, flatPages) {
  const entries = flatPages
    .filter((p) => p.page.meta?.sitemap)
    .map((p) => ({
      key: p.key,
      path: pathTemplate(p.segments),
      priority: p.page.meta?.sitemapPriority ?? 0.5,
      changeFreq: p.page.meta?.sitemapChangeFreq ?? 'monthly',
    }));
  return [
    '// AUTO-GENERATED. Consumed by app/sitemap.ts.',
    `export const SITEMAP_ENTRIES = ${JSON.stringify(entries, null, 2)} as const;`,
    '',
  ].join('\n');
}

// ----------------------------------------------------------------------------
// 6. Main
// ----------------------------------------------------------------------------

function main() {
  const config = loadConfig();
  const flatPages = flattenConfig(config);

  const genContent = buildersTree(config, flatPages);
  const jsonContent = JSON.stringify(buildRoutesJson(config, flatPages), null, 2);
  const sitemapContent = buildSitemap(config, flatPages);

  if (isCheck) {
    // Modo CI: comparar raw output con disco. Si difiere → exit 1.
    const drift = [];
    if (!existsSync(OUT_GEN) || readFileSync(OUT_GEN, 'utf8') !== genContent)
      drift.push('lib/routes/gen.ts');
    if (!existsSync(OUT_JSON) || readFileSync(OUT_JSON, 'utf8') !== jsonContent)
      drift.push('lib/routes/routes.json');
    if (!existsSync(OUT_SITEMAP) || readFileSync(OUT_SITEMAP, 'utf8') !== sitemapContent)
      drift.push('lib/routes/sitemap.gen.ts');
    if (drift.length) {
      console.error(`[route-gen] ❌ DRIFT detectado en ${drift.length} archivo(s):`);
      for (const f of drift) console.error(`  - ${f}`);
      console.error('Run `npm run routes:gen` y commit los cambios.');
      process.exit(1);
    }
    console.log('[route-gen] ✅ Sin drift. Generados coinciden con config.');
    return;
  }

  // Modo write: NO biome format. El codegen ya emite código compatible.
  // (Manualmente puedes correr `npm run format` después si quieres.)
  writeFileSync(OUT_GEN, genContent);
  writeFileSync(OUT_JSON, jsonContent);
  writeFileSync(OUT_SITEMAP, sitemapContent);

  console.log(`[route-gen] ✅ Generados:`);
  console.log(`  - ${OUT_GEN.replace(REPO_ROOT + '/', '')}`);
  console.log(`  - ${OUT_JSON.replace(REPO_ROOT + '/', '')}`);
  console.log(`  - ${OUT_SITEMAP.replace(REPO_ROOT + '/', '')}`);
  console.log(`  ${flatPages.length} rutas totales.`);
}

main();
