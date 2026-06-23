#!/usr/bin/env node
// PreToolUse hook (Claude Code) — DESIGN LOCK a nivel agente para el rol diseño.
//
// Propósito: cuando una sesión de Claude tiene armado el toggle `.design-lock`
// (rol Laurent), BLOQUEA cualquier Write/Edit/MultiEdit sobre ficheros que NO
// sean de la capa de views. Es el complemento "edit-time" del pre-commit
// `.design-lock` (commit-time): impide la edición ANTES de que ocurra, no solo
// el commit. Doctrina: apps/web/CLAUDE.laurent.md + docs/VIEW_AUTHORING.md.
//
// Instalación (en la máquina de Laurent, NO compartido), settings de Claude:
//   "hooks": { "PreToolUse": [ { "matcher": "Write|Edit|MultiEdit",
//     "hooks": [ { "type": "command",
//       "command": "node \"$CLAUDE_PROJECT_DIR/apps/web/scripts/laurent-view-only-hook.mjs\"" } ] } ] }
//
// Comportamiento:
//   - Si NO existe `.design-lock` subiendo desde el fichero → ALLOW (no-op). Así
//     no afecta a Carles ni a nadie sin el lock armado.
//   - Si existe `.design-lock` → solo permite *-view.tsx, *-view-props.ts,
//     *-view.test.tsx y *.md; cualquier otro fichero se BLOQUEA (exit 2).
//   - Fail-open ante error de parseo/lectura: nunca rompe la sesión (el
//     pre-commit sigue siendo el backstop duro).

import { existsSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const VIEW_ALLOW = /(?:-view\.tsx|-view-props\.ts|-view\.test\.tsx)$/;

function readStdin() {
  return new Promise((res) => {
    let data = '';
    process.stdin.on('data', (c) => {
      data += c;
    });
    process.stdin.on('end', () => res(data));
    // Si no llega nada en 2s, seguimos (fail-open).
    setTimeout(() => res(data), 2000);
  });
}

function findLockRoot(startDir) {
  let dir = startDir;
  // Subir hasta la raíz buscando el toggle .design-lock.
  // eslint-disable-next-line no-constant-condition
  while (true) {
    if (existsSync(resolve(dir, '.design-lock'))) return dir;
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function allow() {
  process.exit(0);
}

function block(reason) {
  // PreToolUse: exit 2 + stderr → Claude bloquea la tool y le pasa el motivo.
  process.stderr.write(reason);
  process.exit(2);
}

try {
  const raw = await readStdin();
  if (!raw.trim()) allow();

  const payload = JSON.parse(raw);
  const filePath = payload?.tool_input?.file_path;
  if (!filePath || typeof filePath !== 'string') allow();

  const abs = resolve(filePath);
  const lockRoot = findLockRoot(dirname(abs));
  if (!lockRoot) allow(); // sin lock armado → no es sesión de diseño → permitir

  const rel = relative(lockRoot, abs).replace(/\\/g, '/');
  const isView = VIEW_ALLOW.test(rel) || rel.endsWith('.md');
  if (isView) allow();

  block(
    `🔒 DESIGN LOCK (rol diseño/Laurent): solo puedes editar la capa de views ` +
      `(*-view.tsx, *-view-props.ts, *-view.test.tsx, *.md). Fichero fuera de scope: ` +
      `${rel}\nSi necesitas tocar contrato/mock/i18n/ruta/token, NO lo hagas: ` +
      `deja "// TODO(carles): ..." en la view y avisa a Carles. (Doctrina: apps/web/CLAUDE.laurent.md)`,
  );
} catch {
  // Cualquier fallo del hook → fail-open (el pre-commit .design-lock es el backstop).
  allow();
}
