#!/usr/bin/env node
// i18n audit — radar de deuda de traducción.
//
// El ESPAÑOL (`es`) es la fuente de verdad. Cada diccionario debe tener los 7 locales
// como traducción REAL. Este script detecta, por diccionario:
//   - locales FALTANTES (no declarados)            → error (rompe build igualmente por el tipo)
//   - locales en FALLBACK (alias `ca: en`)         → deuda: traducción pendiente
//
// Workflow (motor de traducción = Claude en sesión): editas `es` → corres este audit →
// te dice qué locales/dicts faltan por traducir → se traducen → el audit queda verde.
//
// Uso:  node scripts/i18n-audit.mjs            (reporta; exit 1 si hay FALTANTES)
//       node scripts/i18n-audit.mjs --strict   (exit 1 también si hay FALLBACKS pendientes)

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SUPPORTED = ['es', 'en', 'ca', 'fr', 'de', 'it', 'pt'];
const DIR = join(process.cwd(), 'lib', 'i18n', 'dictionaries');
const strict = process.argv.includes('--strict');

const C = {
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
};

// Extrae el objeto `{ ... }` que sigue a `_DICTIONARIES ... =` por conteo de llaves.
function extractDictObject(src) {
  const marker = src.search(/_DICTIONARIES\b[^=]*=\s*\{/);
  if (marker === -1) return null;
  const start = src.indexOf('{', marker);
  let depth = 0;
  for (let i = start; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}') {
      depth--;
      if (depth === 0) return src.slice(start + 1, i);
    }
  }
  return null;
}

// Para cada locale: 'real' (shorthand `es`), 'fallback:<target>' (alias `ca: en`), o 'missing'.
function classifyLocales(objBody) {
  const out = {};
  for (const loc of SUPPORTED) {
    const alias = objBody.match(new RegExp(`(?:^|[\\s,{])${loc}\\s*:\\s*([a-zA-Z_]\\w*)`));
    if (alias) {
      out[loc] = `fallback:${alias[1]}`;
      continue;
    }
    const shorthand = objBody.match(new RegExp(`(?:^|[\\s,{])${loc}\\s*(?:,|$|\\n)`));
    out[loc] = shorthand ? 'real' : 'missing';
  }
  return out;
}

const files = readdirSync(DIR).filter((f) => f.endsWith('.ts') && f !== 'index.ts');

let missingTotal = 0;
let fallbackTotal = 0;
const rows = [];

for (const file of files) {
  const src = readFileSync(join(DIR, file), 'utf8');
  const body = extractDictObject(src);
  if (!body) {
    rows.push({ file, status: 'skip', detail: 'sin _DICTIONARIES (¿helper?)' });
    continue;
  }
  const cls = classifyLocales(body);
  const missing = SUPPORTED.filter((l) => cls[l] === 'missing');
  const fallback = SUPPORTED.filter((l) => cls[l].startsWith('fallback'));
  missingTotal += missing.length;
  fallbackTotal += fallback.length;
  rows.push({
    file,
    status: missing.length ? 'missing' : fallback.length ? 'fallback' : 'ok',
    missing,
    fallback,
  });
}

console.log(C.bold('\nTrainingView · i18n audit'));
console.log(
  C.dim(`Fuente de verdad: es · ${SUPPORTED.length} locales · ${files.length} diccionarios\n`),
);

for (const r of rows) {
  if (r.status === 'ok') {
    console.log(`  ${C.green('✓')} ${r.file.padEnd(16)} ${C.dim('7/7 reales')}`);
  } else if (r.status === 'skip') {
    console.log(`  ${C.dim('–')} ${r.file.padEnd(16)} ${C.dim(r.detail)}`);
  } else if (r.status === 'fallback') {
    console.log(
      `  ${C.yellow('▲')} ${r.file.padEnd(16)} ${C.yellow(`fallback (sin traducir): ${r.fallback.join(', ')}`)}`,
    );
  } else {
    console.log(
      `  ${C.red('✗')} ${r.file.padEnd(16)} ${C.red(`FALTAN: ${r.missing.join(', ')}`)}${r.fallback.length ? C.yellow(` · fallback: ${r.fallback.join(', ')}`) : ''}`,
    );
  }
}

console.log('');
if (missingTotal) {
  console.log(C.red(`✗ ${missingTotal} locale(s) FALTANTE(s). Cada dict debe declarar los 7.`));
  process.exit(1);
}
if (fallbackTotal) {
  const msg = `▲ ${fallbackTotal} locale(s) en fallback (pendiente traducción real desde es).`;
  if (strict) {
    console.log(C.red(`${msg} (--strict)`));
    process.exit(1);
  }
  console.log(C.yellow(msg));
  console.log(
    C.dim(
      '  → traducir desde `es` y reemplazar el alias por un objeto real. Detalle: docs/I18N.md',
    ),
  );
  process.exit(0);
}
console.log(C.green('✓ Sin deuda de traducción. Todos los dicts con los 7 locales reales.'));
process.exit(0);
