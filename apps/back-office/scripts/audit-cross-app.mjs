#!/usr/bin/env node
// audit-cross-app.mjs — guard de frontera del back-office (monorepo TrainingView).
//
// Regla: el back-office consume la app de usuario SOLO por la superficie `@shared/*`
// (apps/web/shared). NUNCA debe importar internos de la app (`@/lib/*`, `@/components/*`,
// `@/features/*`, `@/shared/*` viejo) que resuelvan a `../web/*` vía el alias dual.
//
// Cómo distingue local vs cross-app: el alias del back-office es `@/* → ['./*','../web/*']`.
// Un import `@/<seg>/...` es LOCAL si existe `apps/back-office/<seg>/...`; si no, resuelve a
// la app (cross-app) y solo se permite si es `@shared/*` (o un allowlist temporal).
//
// Esto hace cumplir la frontera a nivel de import, independientemente de que el alias dual
// siga abierto (cerrarlo del todo requiere que la superficie shared de la app sea
// autocontenida — follow-up del ADR app-backoffice-shared-boundary).
//
// Uso: node scripts/audit-cross-app.mjs   (desde apps/back-office/)

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { cwd, exit } from 'node:process';

const ROOT = cwd(); // apps/back-office
const EXT = new Set(['.ts', '.tsx']);
const SKIP = new Set(['node_modules', '.next', 'out', 'build', '.git', 'scripts']);

// Allowlist: imports cross-app conocidos y deliberados.
// - translation-workbench: componente de dominio admin que aún vive en
//   apps/web/components/admin/ (su único test está en apps/web). Relocación pendiente.
// - lib/i18n/locales + lib/i18n/dictionaries/*: el i18n admin (/admin/i18n) lee a
//   PROPÓSITO los locales (SSoT) y los diccionarios REALES de la app de producto para
//   mostrar/gestionar sus traducciones (decisión Carles: "ligado al i18n de la app").
//   Es la fuente de verdad de las traducciones del producto; no se duplica. Follow-up
//   opcional: exponerlos vía @shared/* si se quiere cerrar el acoplamiento.
const CROSS_APP_ALLOWLIST = [
  /^@\/components\/admin\/translation-workbench$/,
  /^@\/lib\/i18n\/locales$/,
  /^@\/lib\/i18n\/dictionaries\//,
  /^@\/lib\/api\/base-url$/,
];

const violations = [];

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    if (SKIP.has(name)) continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) yield* walk(p);
    else {
      const i = name.lastIndexOf('.');
      if (i > -1 && EXT.has(name.slice(i))) yield p;
    }
  }
}

// ¿`@/<rest>` existe localmente en apps/back-office?
function isLocal(rest) {
  const base = join(ROOT, rest);
  for (const cand of [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    join(base, 'index.ts'),
    join(base, 'index.tsx'),
  ]) {
    try {
      statSync(cand);
      return true;
    } catch {}
  }
  return false;
}

for (const file of walk(ROOT)) {
  const text = readFileSync(file, 'utf8');
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(/from\s+['"](@\/[^'"]+)['"]/);
    if (!m) continue;
    const spec = m[1]; // p.ej. @/lib/api/client
    if (CROSS_APP_ALLOWLIST.some((re) => re.test(spec))) continue;
    const rest = spec.slice(2); // sin '@/'
    if (!isLocal(rest)) {
      violations.push({
        file: rel,
        line: i + 1,
        spec,
        msg: `import cross-app a interno de la app: ${spec} — usa @shared/* (la superficie compartida)`,
      });
    }
  }
}

if (violations.length === 0) {
  console.log('✓ cross-app: el back-office consume la app solo por @shared/* (frontera limpia).');
  exit(0);
}

console.error(`❌ ${violations.length} import(s) cross-app fuera de @shared/*:`);
for (const v of violations.slice(0, 40)) console.error(`   ${v.file}:${v.line}  ${v.msg}`);
if (violations.length > 40) console.error(`   … y ${violations.length - 40} más`);
exit(1);
