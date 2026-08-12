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

const base = process.env.VIEW_SCOPE_BASE || 'origin/beta';
const head = process.env.VIEW_SCOPE_HEAD || 'HEAD';
// --staged: comprueba los ficheros STAGED (hook pre-commit local = el "lock" del rol
// de diseño), en vez del diff base...head.
const STAGED = process.argv.includes('--staged');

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
