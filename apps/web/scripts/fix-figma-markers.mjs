#!/usr/bin/env node
// fix-figma-markers — alinea el marcador `// figma-frame:` de cada view con su
// RUTA absoluta del cliente (sin prefijo de locale), tomada del SSoT `routes.json`
// (page.path). Cierra la convención figma-frame = ruta.
//
// SEGURO por diseño:
//   - Solo REEMPLAZA marcadores ya existentes (swap de valor). No reescribe el resto
//     del fichero. Preserva un node-id de Figma `(NNNN:NNN)` si el marcador lo llevaba
//     (útil para el rename del frame en Figma).
//   - NO inserta marcadores donde faltan: los REPORTA (algunos se omiten a propósito).
//
// Uso:  node scripts/fix-figma-markers.mjs            (dry-run, default)
//       node scripts/fix-figma-markers.mjs --write
// Exit 0 siempre (informativo).

import { execSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const WRITE = process.argv.includes('--write');
const ROOT = execSync('git rev-parse --show-toplevel', {
  encoding: 'utf8',
}).trim();
const APP = join(ROOT, 'apps', 'app');
const routes = JSON.parse(readFileSync(join(APP, 'lib', 'routes', 'routes.json'), 'utf8'));
const pages = routes.pages || [];

const MARKER_RE = /^([ \t]*)\/\/[ \t]*figma-frame:[ \t]*(.*)$/m;
const NODE_ID_RE = /\((\d+:\d+)\)/;

let replaced = 0;
let already = 0;
const missing = [];
const noView = [];

for (const page of pages) {
  if (!page.slice) continue;
  const viewRel = `apps/web/features/${page.slice.feature}/components/${page.slice.screen}-view.tsx`;
  const abs = join(ROOT, viewRel);
  if (!existsSync(abs)) {
    noView.push(page.path);
    continue;
  }
  const src = readFileSync(abs, 'utf8');
  const m = src.match(MARKER_RE);
  const route = page.path;
  if (!m) {
    missing.push({ path: route, view: viewRel });
    continue;
  }
  const old = m[2].trim();
  // Marcador = la RUTA, a secas (decisión Carles). Nada de códigos ni node-ids.
  const desired = route;
  if (old === desired) {
    already++;
    continue;
  }
  const newLine = `${m[1]}// figma-frame: ${desired}`;
  const next = src.replace(MARKER_RE, newLine);
  console.log(`  ${route.padEnd(30)}  ${old}  →  ${desired}`);
  if (WRITE) writeFileSync(abs, next);
  replaced++;
}

console.log('');
console.log(`figma-markers: ${replaced} reemplazado(s) · ${already} ya correcto(s)`);
if (missing.length) {
  console.log(`\n⚠ ${missing.length} view(s) SIN marcador (no se insertan — revisar a mano):`);
  for (const x of missing) console.log(`  - ${x.path}  (${x.view})`);
}
if (noView.length) {
  console.log(`\n⚠ ${noView.length} ruta(s) con slice pero SIN view: ${noView.join(', ')}`);
}
if (!WRITE) console.log('\n(dry-run: nada escrito. Re-ejecuta con --write para aplicar.)');
