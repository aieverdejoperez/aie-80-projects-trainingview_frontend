// Loads the KB markdown files bundled under ./kb into memory. Node-runtime only (uses
// `fs` + `import.meta.url`) — the Next.js route handlers that consume this must NOT
// set `export const runtime = 'edge'`. Requires `packages/siku/src/prompt/kb/**/*.md`
// to be included in the standalone build's file trace — see
// `apps/web/next.config.mjs` `outputFileTracingIncludes`.

import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KB_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'kb');

function readKb(filename: string): string {
  return readFileSync(path.join(KB_DIR, filename), 'utf-8');
}

export interface KBSections {
  identity: string;
  notation: string;
  /** Seguridad/banderas rojas — TRANSVERSAL: entra siempre en el system prompt (§Trust&Safety). */
  safety: string;
  /** Only swim exists as of Phase 2. bike/run/strength land in Phase 5 (SIKU_SPEC.md §14). */
  sportSwim: string;
  /** [S3, Phase 4] Reglas de periodización — solo entra en el prompt de `plan_mutator`. */
  planningRules: string;
  /** [S4, Phase 5] Interpretación de carga/forma — solo entra en `monitoring_reader`. */
  loadMetrics: string;
}

let cached: KBSections | null = null;

export function loadKb(): KBSections {
  if (!cached) {
    cached = {
      identity: readKb('siku-identity.md'),
      notation: readKb('notation-v5.md'),
      safety: readKb('safety.md'),
      sportSwim: readKb('sport-swim.md'),
      planningRules: readKb('planning-rules.md'),
      loadMetrics: readKb('load-metrics.md'),
    };
  }
  return cached;
}

let cachedPlatformGuide: string | null = null;

/**
 * KB de la guía de la plataforma (tool `platform.info`). DELIBERADAMENTE fuera de
 * `loadKb()`/`KBSections`: no entra en el system prompt base, así que no altera el
 * `kb_version` del pattern cache (F3) ni el presupuesto de tokens del prompt — el
 * modelo lo recibe bajo demanda como tool_result, sección a sección.
 */
export function loadPlatformGuide(): string {
  if (cachedPlatformGuide === null) {
    cachedPlatformGuide = readKb('platform-guide.md');
  }
  return cachedPlatformGuide;
}
