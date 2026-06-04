#!/usr/bin/env tsx
/**
 * Validador del registry (SSoT del frontend).
 *
 * Carga `docs/registry.json` y valida invariantes estructurales del registro.
 * Hoy valida el bloque `code` por frame (ancla de re-import Figma → archivos):
 * para cada frame que declare `code`, comprueba que los paths apuntados
 * (view / props / container / page / queries[]) existen en disco.
 *
 * La raíz es `process.cwd()` porque el script se ejecuta desde `frontend/`
 * (`npm run registry:validate` → `tsx scripts/validate-registry.ts`).
 *
 * Exit code 1 si encuentra errores (gate de pre-commit / CI).
 */

import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const REGISTRY_PATH = path.join(ROOT, 'docs', 'registry.json');

interface FrameCode {
  feature?: string;
  view?: string;
  props?: string;
  container?: string;
  page?: string;
  queries?: string[];
  endpoints?: string[];
}

interface Frame {
  code?: FrameCode;
  [key: string]: unknown;
}

interface Registry {
  frames?: Record<string, Frame>;
  [key: string]: unknown;
}

const errors: string[] = [];

// ─────────────── Carga ───────────────
let registry: Registry;
try {
  registry = JSON.parse(readFileSync(REGISTRY_PATH, 'utf-8')) as Registry;
} catch (err) {
  console.error(`✗ No se pudo leer/parsear ${path.relative(ROOT, REGISTRY_PATH)}: ${String(err)}`);
  process.exit(1);
}

const frames = registry.frames ?? {};

// ─────────────── Validación: bloque code → paths en disco ───────────────
function checkPath(frameId: string, field: string, relPath: string): void {
  const abs = path.join(ROOT, relPath);
  if (!existsSync(abs)) {
    errors.push(`[${frameId}] code.${field} apunta a un path inexistente: ${relPath}`);
  }
}

let framesWithCode = 0;

for (const [frameId, frame] of Object.entries(frames)) {
  const code = frame?.code;
  if (!code) continue;
  framesWithCode += 1;

  if (code.view) checkPath(frameId, 'view', code.view);
  if (code.props) checkPath(frameId, 'props', code.props);
  if (code.container) checkPath(frameId, 'container', code.container);
  if (code.page) checkPath(frameId, 'page', code.page);

  if (Array.isArray(code.queries)) {
    code.queries.forEach((q, i) => checkPath(frameId, `queries[${i}]`, q));
  }
}

// ─────────────── Reporte ───────────────
if (errors.length > 0) {
  console.error(`✗ registry: ${errors.length} error(es) de validación`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(
  `✓ registry: ${Object.keys(frames).length} frames · ${framesWithCode} con bloque code · paths verificados`,
);
