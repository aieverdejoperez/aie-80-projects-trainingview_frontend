#!/usr/bin/env node
// ============================================================================
// route-slice guard — "slice completeness" ANCLADO EN LA RUTA.
// ----------------------------------------------------------------------------
// La SSoT de rutas es `lib/routes/config.ts` → genera `lib/routes/routes.json`
// (vía `scripts/route-gen.mjs`). Cada page de producto declara su `kind`
// (RouteKind) y, cuando tiene pantalla física, su `slice` ({feature, screen}).
//
// Este guard recorre `routes.json` y, por cada page con `kind`, comprueba que
// existan los artefactos que su tipo exige. Ancla en la RUTA (no en los
// ficheros container): a medida que crecen las vistas, el registro de rutas es
// la lista de verdad de QUÉ pantallas deben existir y estar completas.
//
// MATRIZ de artefactos requeridos por `kind`:
//
//   kind                          | view | container | view-props | contract | mock | marker
//   ------------------------------|------|-----------|------------|----------|------|--------
//   app-screen / auth-screen      | req  | req       | warn       | req      | req  | check
//   admin / backoffice            | req  | req       | warn       | req      | req  | check
//   marketing / legal / static    | req  | req       | warn       | —        | —    | check
//
//   Esquema HOMOGÉNEO: toda ruta clasificada lleva la trinidad view+container+view-props
//   (mismo esqueleto, i18n incluido). Solo las rutas CON DATOS exigen además contrato+mock.
//
//   - view:       features/<feature>/components/<screen>-view.tsx
//   - container:  features/<feature>/components/<screen>-container.tsx
//   - view-props: features/<feature>/components/<screen>-view-props.ts   (solo AVISO)
//   - contract:   features/<feature>/api/contracts/*.contract.ts         (>=1, feature-level)
//   - mock:       features/<feature>/api/mocks/*                          (>=1, feature-level)
//   - marker:     comentario líder `// figma-frame:` del view, comparado con la ruta
//                 (sin prefijo de locale). Los códigos tipo `R050` se reportan como
//                 "marker-mismatch (migrar a ruta)" — NO se reescriben los views.
//
// Sub-regla de bajo nivel: `scripts/audit-view-required.mjs` (container ⇒ view).
// Este guard la generaliza anclando en la ruta; aquel sigue valiendo como check
// independiente container→view en todo el repo.
//
// MODO DE ENFORCEMENT (measurement-first):
//   - por defecto SIEMPRE exit 0 (report-only) — no rompe CI antes de revisar números.
//   - `--strict` → exit 1 si hay HARD GAPS (falta view/container/contract/mock requerido).
//     `--json`   → emite el reporte como JSON (para tooling/CI futuro).
//
// Uso:  node scripts/audit-route-slice.mjs [--strict] [--json]
// ============================================================================

import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_APP = resolve(__dirname, '..'); // .../apps/web
const ROUTES_JSON = resolve(REPO_APP, 'lib/routes/routes.json');
const FEATURES_REL = 'apps/web/features'; // relativo a la raíz git (igual que los otros audits)

const STRICT = process.argv.includes('--strict');
const AS_JSON = process.argv.includes('--json');

// Glyphs de reporte.
const OK = '✓';
const BAD = '✗';
const WARN = '⚠';
const SKIP = '·';

// ----------------------------------------------------------------------------
// 0. Listado de ficheros del repo (una sola pasada, como audit-view-required).
//    Anclamos en la RAÍZ git: `git ls-files` devuelve paths relativos a su cwd, y
//    este script puede ejecutarse desde `apps/web` (npm) o desde la raíz (CI). Por
//    eso resolvemos el toplevel y listamos los paths `apps/web/features/**` desde ahí.
// ----------------------------------------------------------------------------

let GIT_ROOT;
try {
  GIT_ROOT = execSync('git rev-parse --show-toplevel', {
    encoding: 'utf8',
  }).trim();
} catch {
  GIT_ROOT = process.cwd();
}

function lsFiles(pattern) {
  try {
    const out = execSync(`git ls-files "${pattern}"`, {
      encoding: 'utf8',
      cwd: GIT_ROOT,
    });
    return out
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
  } catch {
    return [];
  }
}

const ALL_FEATURE_FILES = new Set(lsFiles(`${FEATURES_REL}/**/*`));

function fileExists(relPath) {
  // Tracked-by-git primero (coherente con los demás audits), fallback a fs (raíz git).
  if (ALL_FEATURE_FILES.has(relPath)) return true;
  return existsSync(resolve(GIT_ROOT, relPath));
}

/** ¿La feature tiene al menos un fichero que case el sub-path glob dado? */
function featureHasAny(feature, subGlob) {
  const prefix = `${FEATURES_REL}/${feature}/`;
  for (const f of ALL_FEATURE_FILES) {
    if (f.startsWith(prefix) && subGlob.test(f)) return true;
  }
  return false;
}

const RE_CONTRACT = /\/api\/contracts\/[^/]+\.contract\.ts$/;
const RE_MOCK = /\/api\/mocks\/.+/;

// ----------------------------------------------------------------------------
// 1. figma-frame marker del view: leer las primeras líneas y comparar con la ruta.
// ----------------------------------------------------------------------------

function readFigmaMarker(viewRelPath) {
  let src;
  try {
    src = readFileSync(resolve(GIT_ROOT, viewRelPath), 'utf8');
  } catch {
    return null;
  }
  // Buscar SOLO en las primeras ~15 líneas un comentario líder `// figma-frame: ...`.
  const head = src.split('\n').slice(0, 15);
  for (const line of head) {
    const m = line.match(/^\s*\/\/\s*figma-frame:\s*(.+?)\s*$/);
    if (m) return m[1].trim();
  }
  return null;
}

/**
 * ¿El marcador coincide con la ruta? El objetivo final es que el marcador SEA la
 * ruta (sin locale). Hoy la mayoría son códigos `R0XX`/`R0XX.C0YY` o el formato
 * legacy `PAGE-R0XX...`. Devuelve:
 *   'match'    — el marcador es exactamente la ruta (estado objetivo)
 *   'mismatch' — hay marcador pero NO es la ruta (código a migrar)
 *   'missing'  — no hay marcador
 */
function classifyMarker(marker, routePath) {
  if (!marker) return 'missing';
  if (marker === routePath) return 'match';
  return 'mismatch';
}

// ----------------------------------------------------------------------------
// 2. Matriz por kind.
// ----------------------------------------------------------------------------

// Esquema HOMOGÉNEO: toda ruta clasificada exige la trinidad view + container + view-props
// (mismo esqueleto en toda la app, i18n incluido). Solo las rutas CON DATOS exigen además
// contrato Zod + mock MSW.
const DATA_KINDS = new Set(['app-screen', 'auth-screen', 'admin', 'backoffice']);
const STATIC_KINDS = new Set(['marketing', 'legal', 'static']);

// ----------------------------------------------------------------------------
// 3. Auditar una page.
// ----------------------------------------------------------------------------

function auditPage(page) {
  const { key, path: routePath, kind, slice, routeHandler } = page;

  // route-handler = API/server route, no es pantalla → fuera del guard.
  if (routeHandler) return { key, routePath, kind, status: 'skip', reason: 'route-handler' };
  // page sin kind → no clasificada (no debería pasar tras la anotación), se omite.
  if (!kind) return { key, routePath, kind, status: 'skip', reason: 'sin kind' };

  const requiresData = DATA_KINDS.has(kind);
  const isStatic = STATIC_KINDS.has(kind);

  // Sin slice declarado: nodos de agrupación (app-screen padre, p.ej. /planning) o
  // estáticas cuyas pages viven en app/(landing) y no en features/.
  if (!slice) {
    const reason = isStatic
      ? 'estática sin slice (view en app/(landing), pendiente migrar a features/ para homogeneizar)'
      : 'nodo de agrupación / redirect (sin pantalla propia)';
    return { key, routePath, kind, status: 'no-slice', reason };
  }

  const base = `${FEATURES_REL}/${slice.feature}/components/${slice.screen}`;
  const viewRel = `${base}-view.tsx`;
  const containerRel = `${base}-container.tsx`;
  const propsRel = `${base}-view-props.ts`;

  const hasView = fileExists(viewRel);
  const hasContainer = fileExists(containerRel);
  const hasProps = fileExists(propsRel);
  const hasContract = featureHasAny(slice.feature, RE_CONTRACT);
  const hasMock = featureHasAny(slice.feature, RE_MOCK);

  // Marker: leer del view (si existe) y comparar con la ruta.
  const marker = hasView ? readFigmaMarker(viewRel) : null;
  const markerState = classifyMarker(marker, routePath);

  // Construir el estado por artefacto según la matriz.
  const artifacts = {};
  const hardGaps = [];
  const softWarns = [];

  // Trinidad homogénea: view + container + view-props en TODA ruta clasificada.
  artifacts.view = hasView ? OK : BAD;
  if (!hasView) hardGaps.push('view');

  artifacts.container = hasContainer ? OK : BAD;
  if (!hasContainer) hardGaps.push('container');

  artifacts.viewProps = hasProps ? OK : WARN; // recomendado (aviso, no rompe)
  if (!hasProps) softWarns.push('view-props');

  // Contrato Zod + mock MSW: solo rutas CON DATOS.
  if (requiresData) {
    artifacts.contract = hasContract ? OK : BAD;
    if (!hasContract) hardGaps.push('contract');

    artifacts.mock = hasMock ? OK : BAD;
    if (!hasMock) hardGaps.push('mock');
  } else {
    artifacts.contract = '—';
    artifacts.mock = '—';
  }

  // marker: check (no hard gap; mismatch/missing son señales de migración).
  artifacts.marker = markerState === 'match' ? OK : markerState === 'mismatch' ? WARN : WARN;

  const status =
    hardGaps.length > 0
      ? 'incomplete'
      : softWarns.length > 0 || markerState !== 'match'
        ? 'warn'
        : 'complete';

  return {
    key,
    routePath,
    kind,
    slice,
    status,
    artifacts,
    hardGaps,
    softWarns,
    marker,
    markerState,
    viewRel,
  };
}

// ----------------------------------------------------------------------------
// 4. Main.
// ----------------------------------------------------------------------------

function main() {
  let routes;
  try {
    routes = JSON.parse(readFileSync(ROUTES_JSON, 'utf8'));
  } catch (e) {
    console.error(`route-slice: no pude leer ${ROUTES_JSON} — ${e.message}`);
    console.error('¿Corriste `npm run routes:gen`?');
    process.exit(2);
  }

  const pages = Array.isArray(routes.pages) ? routes.pages : [];
  if (pages.length === 0) {
    console.error(
      'route-slice: routes.json no tiene `pages[]`. Regenera con `npm run routes:gen`.',
    );
    process.exit(2);
  }

  const results = pages.map(auditPage);

  // Particiones para el resumen.
  const audited = results.filter((r) => r.artifacts); // tienen slice + matriz
  const incomplete = audited.filter((r) => r.status === 'incomplete');
  const complete = audited.filter((r) => r.status === 'complete');
  const warned = audited.filter((r) => r.status === 'warn');
  const noSlice = results.filter((r) => r.status === 'no-slice');
  const skipped = results.filter((r) => r.status === 'skip');

  const missingView = audited.filter((r) => r.hardGaps.includes('view'));
  const missingContainer = audited.filter((r) => r.hardGaps.includes('container'));
  const missingContract = audited.filter((r) => r.hardGaps.includes('contract'));
  const missingMock = audited.filter((r) => r.hardGaps.includes('mock'));
  const missingProps = audited.filter((r) => r.softWarns.includes('view-props'));
  const markerMismatch = audited.filter((r) => r.markerState === 'mismatch');
  const markerMissing = audited.filter((r) => r.markerState === 'missing');

  if (AS_JSON) {
    console.log(
      JSON.stringify(
        {
          summary: {
            routesTotal: results.length,
            audited: audited.length,
            complete: complete.length,
            warn: warned.length,
            incomplete: incomplete.length,
            noSlice: noSlice.length,
            skipped: skipped.length,
            missingView: missingView.length,
            missingContainer: missingContainer.length,
            missingContract: missingContract.length,
            missingMock: missingMock.length,
            missingViewProps: missingProps.length,
            markerMismatch: markerMismatch.length,
            markerMissing: markerMissing.length,
          },
          results,
        },
        null,
        2,
      ),
    );
    const hardTotal = incomplete.length;
    process.exit(STRICT && hardTotal > 0 ? 1 : 0);
  }

  // ---- Reporte humano ------------------------------------------------------
  console.log('route-slice — slice completeness anclado en la ruta (routes.json)\n');
  console.log(`Leyenda: ${OK} ok · ${BAD} falta (hard) · ${WARN} aviso · ${SKIP} n/a\n`);

  const fmt = (a) =>
    `view ${a.view}  cont ${a.container}  props ${a.viewProps}  contract ${a.contract}  mock ${a.mock}  marker ${a.marker}`;

  // Agrupar por kind para legibilidad.
  const byKind = {};
  for (const r of audited) {
    if (!byKind[r.kind]) byKind[r.kind] = [];
    byKind[r.kind].push(r);
  }
  for (const kind of Object.keys(byKind).sort()) {
    console.log(`── ${kind} ──`);
    for (const r of byKind[kind].sort((a, b) => a.key.localeCompare(b.key))) {
      const glyph = r.status === 'complete' ? OK : r.status === 'warn' ? WARN : BAD;
      console.log(`  ${glyph} ${r.key}  (${r.routePath})`);
      console.log(`      ${fmt(r.artifacts)}`);
      if (r.markerState === 'mismatch')
        console.log(`      ${WARN} marker "${r.marker}" ≠ ruta "${r.routePath}" (migrar a ruta)`);
      else if (r.markerState === 'missing')
        console.log(`      ${WARN} marker ausente (añadir // figma-frame: ${r.routePath})`);
      if (r.hardGaps.length) console.log(`      ${BAD} hard gaps: ${r.hardGaps.join(', ')}`);
      if (r.softWarns.length) console.log(`      ${WARN} avisos: ${r.softWarns.join(', ')}`);
    }
    console.log('');
  }

  if (noSlice.length) {
    console.log('── sin slice (no auditadas: agrupación / marketing en app/(landing)) ──');
    for (const r of noSlice.sort((a, b) => a.key.localeCompare(b.key))) {
      console.log(`  ${SKIP} ${r.key}  (${r.routePath}) [${r.kind}] — ${r.reason}`);
    }
    console.log('');
  }

  if (skipped.length) {
    console.log('── omitidas (route-handler / sin kind) ──');
    for (const r of skipped.sort((a, b) => a.key.localeCompare(b.key))) {
      console.log(`  ${SKIP} ${r.key}  (${r.routePath}) — ${r.reason}`);
    }
    console.log('');
  }

  // ---- Resumen -------------------------------------------------------------
  console.log('═══ RESUMEN ═══');
  console.log(`  rutas totales (routes.json):   ${results.length}`);
  console.log(`  auditadas (kind + slice):      ${audited.length}`);
  console.log(`    ${OK} completas:                 ${complete.length}`);
  console.log(`    ${WARN} con avisos:                ${warned.length}`);
  console.log(`    ${BAD} incompletas (hard gaps):   ${incomplete.length}`);
  console.log(`  sin slice (agrupación/landing): ${noSlice.length}`);
  console.log(`  omitidas (route-handler):       ${skipped.length}`);
  console.log('  ───');
  console.log(`  falta view:        ${missingView.length}`);
  console.log(`  falta container:   ${missingContainer.length}`);
  console.log(`  falta contract:    ${missingContract.length}`);
  console.log(`  falta mock:        ${missingMock.length}`);
  console.log(`  falta view-props:  ${missingProps.length} (aviso)`);
  console.log(`  marker-mismatch:   ${markerMismatch.length} (R0XX → migrar a ruta)`);
  console.log(`  marker-missing:    ${markerMissing.length}`);
  console.log('');

  const hardTotal = incomplete.length;
  if (hardTotal === 0) {
    console.log(`${OK} route-slice: sin hard gaps. ${complete.length} ruta(s) completa(s).`);
  } else {
    console.log(
      `${STRICT ? BAD : WARN} route-slice: ${hardTotal} ruta(s) con hard gaps (view/container/contract/mock).`,
    );
    if (!STRICT)
      console.log(
        '   (modo report-only: exit 0. Corre con --strict para fallar el build en estos gaps.)',
      );
  }

  process.exit(STRICT && hardTotal > 0 ? 1 : 0);
}

main();
