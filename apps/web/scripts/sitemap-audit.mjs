#!/usr/bin/env node
// scripts/sitemap-audit.mjs (TV-564) — gate de coherencia sitemap <-> páginas públicas.
//
// Detecta dos fallos de cobertura SEO:
//   1. ORPHAN  — existe una page.tsx pública (grupo (landing)) que NO está en el sitemap
//                (no se indexaría).
//   2. STALE   — el sitemap declara una ruta SIN page.tsx (daría 404 al crawler).
//
// Fuente de páginas: app/(landing)/**/page.tsx (las rutas auth/app/onboarding son
// privadas y NO van al sitemap por diseño — ver app/robots.ts). Rutas dinámicas
// ([slug]) se ignoran: no son entradas estáticas de sitemap.
// Fuente de rutas declaradas: lib/routes/sitemap.gen.ts (auto-generado del registry).
//
// Nota: cuando aterrice TV-592 (app/[locale]/), actualizar el glob base.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const LANDING_DIR = join(root, 'app', '(landing)');
const SITEMAP_GEN = join(root, 'lib', 'routes', 'sitemap.gen.ts');

/** Recorre un dir recursivamente y devuelve los page.tsx. */
function findPages(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...findPages(full));
    else if (entry === 'page.tsx') out.push(full);
  }
  return out;
}

/** app/(landing)/pricing/page.tsx -> '/pricing' ; app/(landing)/page.tsx -> '/' */
function toRoute(file) {
  const rel = file
    .slice(LANDING_DIR.length)
    .replace(/\\/g, '/')
    .replace(/\/page\.tsx$/, '');
  return rel === '' ? '/' : rel;
}

const pageRoutes = findPages(LANDING_DIR)
  .map(toRoute)
  .filter((r) => !r.includes('[')); // dinámicas fuera

const declared = [...readFileSync(SITEMAP_GEN, 'utf8').matchAll(/"path":\s*"([^"]+)"/g)].map(
  (m) => m[1],
);

const declaredSet = new Set(declared);
const pageSet = new Set(pageRoutes);

const orphans = pageRoutes.filter((r) => !declaredSet.has(r)); // página sin sitemap
const stale = declared.filter((r) => !pageSet.has(r)); // sitemap sin página

if (orphans.length === 0 && stale.length === 0) {
  console.log(`✓ sitemap coherente: ${pageRoutes.length} páginas públicas, todas declaradas.`);
  process.exit(0);
}

if (orphans.length) {
  console.error(`❌ ${orphans.length} página(s) pública(s) SIN entrada en el sitemap (orphan):`);
  for (const r of orphans)
    console.error(`    ${r}  — declara meta.sitemap en lib/routes/config.ts`);
}
if (stale.length) {
  console.error(`❌ ${stale.length} entrada(s) de sitemap SIN page.tsx (stale → 404):`);
  for (const r of stale)
    console.error(`    ${r}  — crea la página o quita meta.sitemap del registry`);
}
process.exit(1);
