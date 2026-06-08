#!/usr/bin/env node
// audit-admin-routes.mjs — guard de rutas del backoffice (routing-002).
// Prohíbe literales de path de navegación: toda URL viene de ADMIN_ROUTES
// (lib/admin/routes.ts, el SSoT). Análogo a la regla B9 de la app principal,
// pero para el backoffice (rutas planas /admin/*, sin locale).
//
// Falla (exit 1) si encuentra:
//   - un literal de path '/admin/...'  fuera del SSoT  → usa ADMIN_ROUTES.*
//   - un literal de slug español/legacy de la app de producto (/inicio, /soporte…)
//
// Uso: node scripts/audit-admin-routes.mjs
// (se ejecuta en `npm run audit` y, idealmente, en pre-commit/CI)

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { cwd, exit } from 'node:process';

const ROOT = cwd();
const SCAN_DIRS = ['app', 'components', 'features', 'lib'];
const EXTRA_FILES = ['middleware.ts'];
const EXT = new Set(['.ts', '.tsx']);
const SKIP = ['node_modules', '.next', 'out', 'build'];

// El SSoT es el único sitio donde los literales '/admin/...' están permitidos.
// Ahora son DOS ficheros: el config declarativo (`routes-config.ts`, donde vive
// el prefix '/admin') y el derive de la API pública (`routes.ts`). Ambos son la
// fuente de verdad de las rutas; el resto del código usa ADMIN_ROUTES.*.
const SSOT = new Set(['lib/admin/routes.ts', 'lib/admin/routes-config.ts']);

// Slugs español/legacy de la app de PRODUCTO que nunca deben aparecer en el
// backoffice (eran bugs: el backoffice no tiene esas rutas).
const LEGACY = ['inicio', 'mensajes', 'soporte', 'empresa', 'negocio', 'casos', 'carreras'];

// quote/backtick + /admin (con boundary) | + /<legacy>
const ADMIN_RE = /['"`]\/admin(?![A-Za-z0-9-])/;
const LEGACY_RE = new RegExp(`['"\`]/(${LEGACY.join('|')})(?![A-Za-z0-9-])`);

const violations = [];

function* walk(dir) {
  let entries;
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    if (SKIP.includes(name)) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) yield* walk(full);
    else if (EXT.has(extname(full))) yield full;
  }
}

function scan(file) {
  const rel = relative(ROOT, file).replace(/\\/g, '/');
  if (SSOT.has(rel)) return;
  if (/\.(test|spec)\.[tj]sx?$/.test(rel)) return;
  const lines = readFileSync(file, 'utf8').split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const code = lines[i].replace(/\/\/.*$/, '');
    if (ADMIN_RE.test(code)) {
      violations.push({
        rel,
        ln: i + 1,
        msg: "literal '/admin/…' — usa ADMIN_ROUTES.* (@/lib/admin/routes)",
      });
    }
    const m = code.match(LEGACY_RE);
    if (m) {
      violations.push({
        rel,
        ln: i + 1,
        msg: `literal legacy '/${m[1]}/…' — el backoffice no tiene esa ruta de producto`,
      });
    }
  }
}

const files = [];
for (const d of SCAN_DIRS) for (const f of walk(join(ROOT, d))) files.push(f);
for (const f of EXTRA_FILES) {
  try {
    if (statSync(join(ROOT, f)).isFile()) files.push(join(ROOT, f));
  } catch {}
}
for (const f of files) scan(f);

if (violations.length === 0) {
  console.log('✓ admin-routes: sin literales de path. Todo viene de ADMIN_ROUTES.');
  exit(0);
}
console.error(`❌ ${violations.length} literal(es) de path en el backoffice:`);
for (const v of violations.slice(0, 60)) console.error(`    ${v.rel}:${v.ln}  ${v.msg}`);
if (violations.length > 60) console.error(`    … y ${violations.length - 60} más`);
exit(1);
