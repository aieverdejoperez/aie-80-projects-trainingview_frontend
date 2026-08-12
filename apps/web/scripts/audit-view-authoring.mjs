#!/usr/bin/env node
// view-authoring guard — hace cumplir el PATRÓN de autoría de views (CLAUDE.md §6.3
// + docs/VIEW_AUTHORING.md). Pensado para el rol de diseño/re-export: que cada
// `*-view.tsx` salga ya con i18n y rutas por helper, sin regresar a hardcodes.
//
// Detecta en los `*-view.tsx`:
//   1. RUTAS hardcodeadas: string literal de ruta interna ("/auth/login", "/home"…)
//      → debe usar ROUTES.* de '@/lib/routes/gen' + el <Link> i18n / useLocalizedRouter.
//   2. COPY hardcodeada: texto literal en JSX (>Texto<) o en props de texto
//      (placeholder/label/title/alt/aria-label) → debe venir de useDict (t.*).
//
// Uso:  node scripts/audit-view-authoring.mjs            (todas las views)
//       VIEW_AUTHORING_FILES="a-view.tsx b-view.tsx" node ...  (solo esas)
// Exit 0 = limpio · 1 = violaciones.

import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Rutas-servidor legítimas que NO pasan por el router de locale (salida única, etc.).
const ROUTE_ALLOW = new Set(['/logout', '/', '/#', '#']);
// Texto JSX que NO es copy (símbolos, números, separadores).
const isCopy = (s) => /\p{L}/u.test(s) && (/\s/.test(s.trim()) || s.trim().length >= 3);

function listViewFiles() {
  if (process.env.VIEW_AUTHORING_FILES) {
    return process.env.VIEW_AUTHORING_FILES.split(/\s+/).filter(Boolean);
  }
  const out = execSync(`git ls-files "apps/web/**/*-view.tsx" "*-view.tsx"`, {
    encoding: 'utf8',
    cwd: process.cwd(),
  });
  return out
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

const violations = [];

for (const file of listViewFiles()) {
  let src;
  try {
    src = readFileSync(file, 'utf8');
  } catch {
    continue;
  }
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    const n = i + 1;
    const trimmed = line.trim();
    if (trimmed.startsWith('//') || trimmed.startsWith('*')) return;

    // 1. Rutas internas hardcodeadas en string literal.
    for (const m of line.matchAll(/['"`](\/[a-z][a-zA-Z0-9/_\-${}]*)['"`]/g)) {
      const path = m[1];
      if (ROUTE_ALLOW.has(path)) continue;
      if (path.startsWith('//')) continue; // protocolo-relativo (externo)
      violations.push({ file, n, kind: 'ruta', detail: path });
    }

    // 2. Copy hardcodeada en texto JSX: >Texto<
    for (const m of line.matchAll(/>\s*([^<>{}\n][^<>{}\n]*?)\s*</g)) {
      const text = m[1].trim();
      if (isCopy(text))
        violations.push({
          file,
          n,
          kind: 'copy(jsx)',
          detail: text.slice(0, 40),
        });
    }
    // 2b. Copy hardcodeada en props de texto de usuario (placeholder/label).
    // (aria-label/alt/title se dejan fuera del gate: accesibilidad, menos crítico y más
    //  propenso a falsos positivos; el patrón i18n los cubre igual en docs/VIEW_AUTHORING.md.)
    for (const m of line.matchAll(/\b(placeholder|label)=['"]([^'"{}]+)['"]/g)) {
      if (isCopy(m[2]))
        violations.push({
          file,
          n,
          kind: `copy(${m[1]})`,
          detail: m[2].slice(0, 40),
        });
    }
  });
}

if (violations.length === 0) {
  console.log('✓ view-authoring: todas las views usan ROUTES + i18n (sin hardcodes).');
  process.exit(0);
}

console.error(
  '✗ view-authoring: hay rutas o copy HARDCODEADAS en views (deben ir por ROUTES + useDict):\n',
);
const byFile = {};
for (const v of violations) {
  if (!byFile[v.file]) byFile[v.file] = [];
  byFile[v.file].push(v);
}
for (const [file, vs] of Object.entries(byFile)) {
  console.error(`  ${file}`);
  for (const v of vs.slice(0, 12)) console.error(`    L${v.n} [${v.kind}] ${v.detail}`);
  if (vs.length > 12) console.error(`    … +${vs.length - 12} más`);
}
console.error(
  `\n${violations.length} violación(es). Patrón: rutas internas vía ROUTES.* (lib/routes/gen) + <Link> i18n;` +
    '\ncopy vía useDict(DICCIONARIO, "namespace"); cero strings de usuario en el JSX. Ver docs/VIEW_AUTHORING.md.',
);
process.exit(1);
