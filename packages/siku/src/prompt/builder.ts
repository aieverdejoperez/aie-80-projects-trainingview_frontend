// System prompt assembly. SIKU_SPEC.md §8.1/§8.2. Only `session_generator` gates KB
// sections that exist today (identity, notation, swim). `plan_mutator`/`monitoring_reader`
// gate their own KB sections (planning-rules.md, load-metrics.md) once those phases add
// the files — the `surface` param is accepted now so call sites don't change later.

import type { SikuContext, SikuSurface } from '../schemas/siku-context.schema';
import { loadKb } from './kb-loader';

function buildContextBlock(context: SikuContext): string {
  const lines = [
    '## Contexto actual del atleta',
    '',
    `- Ruta activa: ${context.currentRoute}`,
    `- Usuario: ${context.userId}`,
    `- Deporte: ${context.sport}`,
  ];
  if (context.currentLoadMetrics) {
    const { ctl, atl, tsb } = context.currentLoadMetrics;
    lines.push(`- Carga actual: CTL ${ctl} · ATL ${atl} · TSB ${tsb}`);
  }
  if (context.seasonDateRange) {
    lines.push(
      `- Temporada activa: ${context.seasonDateRange.start} → ${context.seasonDateRange.end}`,
    );
  }
  return lines.join('\n');
}

/**
 * `memoryBlock` (SIKU_LEARNING_SPEC.md §4.2 — F4): bloque de memoria por atleta ya
 * renderizado (buildMemoryBlock), inyectado SOLO para el userId autenticado. OJO para
 * los callers: el prompt CON memoria es per-usuario — kb_version y pattern_key del
 * pattern cache (F3) deben computarse sobre el prompt BASE (sin memoryBlock), o cada
 * usuario invalidaría la caché comunitaria.
 */
export function buildSystemPrompt(
  context: SikuContext,
  surface: SikuSurface,
  memoryBlock?: string,
): string {
  const kb = loadKb();
  const sections = [kb.identity, kb.notation];
  if (context.sport === 'swimming') sections.push(kb.sportSwim);
  // [S3, Phase 4] La superficie de temporadas gatea las reglas de periodización: solo
  // aquí importan macro/meso/micro y las mutaciones planning.* (SIKU_SPEC.md §8.2).
  if (surface === 'plan_mutator') sections.push(kb.planningRules);
  // [S4, Phase 5] El Monitoring Reader gatea la guía de interpretación de carga/forma
  // (TSB/CTL/ATL) para el Q&A de métricas (SIKU_SPEC.md §8.2).
  if (surface === 'monitoring_reader') sections.push(kb.loadMetrics);
  sections.push(buildContextBlock(context));
  if (memoryBlock) sections.push(memoryBlock);
  return sections.filter(Boolean).join('\n\n---\n\n');
}
