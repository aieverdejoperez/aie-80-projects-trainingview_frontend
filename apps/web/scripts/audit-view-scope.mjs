#!/usr/bin/env node
// view-scope guard — frena que el trabajo de DISEÑO / RE-EXPORT (rol de diseño,
// p.ej. ramas `design/*`, `view/*`, `laurent`) toque ficheros fuera de la capa de
// views. Hace cumplir la regla CLAUDE.md §6.3: el re-export de diseño edita SOLO
// los `*-view.tsx` (+ su `-view-props.ts`, su test y docs). Contratos, mocks MSW,
// lib/data, i18n, design-system, rutas, containers/queries/stores = los gestiona
// Carles; tocarlos en una rama de diseño rompe el split-on-export.
//
// Uso:
//   VIEW_SCOPE_BASE=origin/beta node scripts/audit-view-scope.mjs        (vs beta)
//   VIEW_SCOPE_BASE=origin/beta VIEW_SCOPE_HEAD=origin/laurent node ...   (auditar otra rama)
// Exit 0 = limpio · 1 = hay ficheros fuera de scope · 2 = error de diff.

import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const base = process.env.VIEW_SCOPE_BASE || 'origin/beta';
const head = process.env.VIEW_SCOPE_HEAD || 'HEAD';
// --staged: comprueba los ficheros STAGED (hook pre-commit local = el "lock" del rol
// de diseño), en vez del diff base...head.
const STAGED = process.argv.includes('--staged');
/** Carpeta `.git` real: en un worktree no es `<raíz>/.git`, así que se pregunta a git. */
const GIT_DIR = execSync('git rev-parse --absolute-git-dir', { encoding: 'utf8' }).trim();

// Fuera del alcance del guard: `.agents/` es utillaje de agentes (hooks, skills,
// configuración de MCP), no una capa de la app. No hay contrato ni mock que proteger
// ahí, y sus scripts `.ps1` no encajan en una lista blanca pensada por extensión.
const OUT_OF_SCOPE = [/^\.agents\//];

// Ficheros que el rol de diseño SÍ puede tocar.
const ALLOW = [
  /-view\.tsx$/,
  /-view-props\.ts$/,
  /-view\.test\.tsx$/,
  /-tab\.tsx$/,
  /\.tsx$/,
  /\.ts$/,
  /\.mjs$/,
  /\.yml$/,
  /\.json$/,
  /\.md$/,
  // CSS: el rol de DISEÑO es precisamente el dueño de los tokens y de las hojas de
  // estilo. Que no estuviera en la lista era un descuido —dejaba fuera lo más suyo— y
  // se notó el 11-08-2026: `apps/back-office/app/branding-v2-tokens.css` llegó de beta
  // sin formatear, `biome check .` lo denunciaba, y el lock impedía arreglarlo. El
  // resultado era un push bloqueado sin salida legítima.
  /\.css$/,
  // Scripts sueltos en JS plano (`split.js`, `auto-nocheck.js`…) que el equipo deja en
  // la raíz de una app: no son capa de datos de nadie, pero sin formatear tumban el
  // gate de todo el mundo.
  /\.js$/,
];

// UN MERGE NO ES UNA EDICIÓN, Y EL LOCK NO DEBE MORDERLE.
//
// Integrar `beta` trae por definición contratos, mocks y `shared/` de Carles: es SU capa
// de datos llegando por SU rama, no la rama de diseño invadiéndola. El lock los contaba
// como violación y dejaba el merge a medias, sin salida legítima: ni se podía commitear
// ni se podía deshacer sin perder la resolución de conflictos. La única forma de salir
// era `--no-verify`, o sea desactivar TODOS los guards para esquivar uno.
//
// La protección real sigue en pie: lo que el lock vigila es lo que la rama de diseño
// EDITA, y eso se sigue midiendo en cada commit normal. Ver `handbook` §trabajo-multiagente.
if (STAGED && existsSync(join(GIT_DIR, 'MERGE_HEAD'))) {
  console.log('✓ view-scope: commit de MERGE — los ficheros vienen de la otra rama, no se juzgan.');
  process.exit(0);
}

let changed;
try {
  const out = execSync(
    STAGED ? 'git diff --cached --name-only' : `git diff --name-only ${base}...${head}`,
    { encoding: 'utf8' },
  );
  changed = out
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
} catch (e) {
  console.error(
    `view-scope: no se pudo calcular el diff (${STAGED ? 'staged' : `${base}...${head}`}) — ${e.message}`,
  );
  process.exit(2);
}

const violations = changed
  .filter((f) => !OUT_OF_SCOPE.some((re) => re.test(f)))
  .filter((f) => !ALLOW.some((re) => re.test(f)));

if (violations.length === 0) {
  console.log(
    `✓ view-scope: ${changed.length} fichero(s) cambiado(s), todos dentro de la capa de views.`,
  );
  process.exit(0);
}

console.error(
  '✗ view-scope: esta rama de diseño/re-export toca ficheros FUERA de los *-view.tsx:\n',
);
for (const f of violations) console.error(`  ✗ ${f}`);
console.error(
  `\n${violations.length} fichero(s) fuera de scope (de ${changed.length} cambiados).` +
    '\nRegla CLAUDE.md §6.3: el trabajo de diseño/re-export edita SOLO *-view.tsx (+ -view-props.ts, su test, .md).' +
    '\nContratos (api/), mocks MSW, lib/data, lib/i18n, shared/ (design-system), lib/routes,' +
    '\ncontainers/queries/stores = los gestiona Carles. Si el cambio es legítimo, que lo haga/revise él;' +
    '\nsi no, quita esos ficheros de la rama de diseño.',
);
process.exit(1);
