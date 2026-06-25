#!/usr/bin/env node
// view-required guard — hace cumplir "una *-view.tsx por pantalla" (split-on-export).
// Regla: cada `*-container.tsx` (el controlador de una pantalla) DEBE tener su
// `*-view.tsx` hermano. El container lleva estado/queries/efectos/navegación
// (capa de Carles); la view es la presentación pura (capa de diseño/Laurent).
// Sin view, la pantalla no respeta el contrato split-on-export.
//
// `*-view-props.ts` se reporta como AVISO (recomendado, no bloqueante aquí: el
// shape de props lo enforce boundaries:audit/B10 donde aplica el marcador figma-frame).
//
// Uso:  node scripts/audit-view-required.mjs
// Exit 0 = toda pantalla tiene view · 1 = hay containers sin view · 2 = error.

import { execSync } from 'node:child_process';

function lsFiles(pattern) {
  const out = execSync(`git ls-files "${pattern}"`, {
    encoding: 'utf8',
    cwd: process.cwd(),
  });
  return out
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

let containers;
let allFiles;
try {
  containers = lsFiles('apps/web/**/*-container.tsx').concat(lsFiles('**/*-container.tsx'));
  containers = [...new Set(containers)].filter((f) => !f.endsWith('.test.tsx'));
  allFiles = new Set(lsFiles('apps/web/**/*.tsx').concat(lsFiles('**/*.tsx')));
} catch (e) {
  console.error(`view-required: no se pudo listar ficheros — ${e.message}`);
  process.exit(2);
}

const missingView = [];
const missingProps = [];

for (const container of containers) {
  // login-container.tsx → login-view.tsx · login-view-props.ts
  const base = container.replace(/-container\.tsx$/, '');
  const viewFile = `${base}-view.tsx`;
  const propsFile = `${base}-view-props.ts`;
  if (!allFiles.has(viewFile)) {
    missingView.push({ container, expected: viewFile });
  }
  // props: aviso (no todos los views los necesitan declarados aún).
  try {
    execSync(`git ls-files --error-unmatch "${propsFile}"`, {
      stdio: 'ignore',
      cwd: process.cwd(),
    });
  } catch {
    missingProps.push({ container, expected: propsFile });
  }
}

if (missingProps.length > 0) {
  console.warn(
    `⚠ view-required: ${missingProps.length} container(es) sin -view-props.ts (recomendado):`,
  );
  for (const m of missingProps) console.warn(`  ⚠ ${m.container} → falta ${m.expected}`);
  console.warn('');
}

if (missingView.length === 0) {
  console.log(
    `✓ view-required: ${containers.length} pantalla(s) (container), todas con su *-view.tsx.`,
  );
  process.exit(0);
}

console.error('✗ view-required: pantallas (container) SIN su *-view.tsx:\n');
for (const m of missingView) console.error(`  ✗ ${m.container} → falta ${m.expected}`);
console.error(
  `\n${missingView.length} pantalla(s) sin view (de ${containers.length} containers).` +
    '\nRegla split-on-export: toda pantalla = container (lógica, Carles) + view (presentación, diseño)' +
    ' + view-props (contrato). Crea el *-view.tsx que falta. Ver docs/VIEW_AUTHORING.md.',
);
process.exit(1);
