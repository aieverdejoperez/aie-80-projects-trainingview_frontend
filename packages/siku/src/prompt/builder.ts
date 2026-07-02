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

export function buildSystemPrompt(context: SikuContext, _surface: SikuSurface): string {
  const kb = loadKb();
  const sections = [kb.identity, kb.notation];
  if (context.sport === 'swimming') sections.push(kb.sportSwim);
  sections.push(buildContextBlock(context));
  return sections.filter(Boolean).join('\n\n---\n\n');
}
