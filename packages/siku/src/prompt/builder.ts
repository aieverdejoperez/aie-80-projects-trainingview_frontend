// System prompt assembly. SIKU_SPEC.md §8.1/§8.2. Only `session_generator` gates KB
// sections that exist today (identity, notation, swim). `plan_mutator`/`monitoring_reader`
// gate their own KB sections (planning-rules.md, load-metrics.md) once those phases add
// the files — the `surface` param is accepted now so call sites don't change later.

import type { SikuContext, SikuSurface } from '../schemas/siku-context.schema';
import { loadKb } from './kb-loader';
import { type SystemPromptParts, joinSystemParts } from './system-parts';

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
/**
 * Igual que buildSystemPrompt pero devuelve el prompt TROCEADO en prefijo estático
 * (cacheable: identity+notation+KB) y contexto volátil (per-request: atleta + memoria),
 * para que el adapter Anthropic marque el prefijo con cache_control (−90% del input, gap
 * #2 de SIKU_SELF_IMPROVEMENT_STRATEGY.md). `joinSystemParts` de las dos partes es
 * BYTE-IDÉNTICO a buildSystemPrompt → kb_version y pattern_key (que se computan sobre el
 * prompt base) NO cambian: el modelo ve el mismo prompt, solo se marca dónde cortar la caché.
 */
export function buildSystemPromptParts(
  context: SikuContext,
  surface: SikuSurface,
  memoryBlock?: string,
): SystemPromptParts {
  const kb = loadKb();
  // safety = TRANSVERSAL: entra siempre, en todas las superficies, justo tras la identidad
  // (banderas rojas + escalado a humano; SIKU_SPEC.md §Trust&Safety). Es contenido estable
  // → cacheable con el resto del prefijo (prompt caching).
  const staticSections = [kb.identity, kb.notation, kb.safety];
  if (context.sport === 'swimming') staticSections.push(kb.sportSwim);
  // [S3, Phase 4] La superficie de temporadas gatea las reglas de periodización: solo
  // aquí importan macro/meso/micro y las mutaciones planning.* (SIKU_SPEC.md §8.2).
  if (surface === 'plan_mutator') staticSections.push(kb.planningRules);
  // [S4, Phase 5] El Monitoring Reader gatea la guía de interpretación de carga/forma
  // (TSB/CTL/ATL) para el Q&A de métricas (SIKU_SPEC.md §8.2).
  if (surface === 'monitoring_reader') staticSections.push(kb.loadMetrics);
  const volatileSections = [buildContextBlock(context)];
  if (memoryBlock) volatileSections.push(memoryBlock);
  return {
    staticPrefix: staticSections.filter(Boolean).join('\n\n---\n\n'),
    volatile: volatileSections.filter(Boolean).join('\n\n---\n\n'),
  };
}

export function buildSystemPrompt(
  context: SikuContext,
  surface: SikuSurface,
  memoryBlock?: string,
): string {
  return joinSystemParts(buildSystemPromptParts(context, surface, memoryBlock));
}
