// Capa 2 del eval harness (SIKU_LEARNING_SPEC.md §5.2): LLM-judge con haiku (T1 —
// barato, ~$0.02 la corrida completa). SOLO corre cuando hay ANTHROPIC_API_KEY; el
// modo fixtures (CI, dev sin key) se queda en la capa 1 objetiva.
//
// El juez puntúa 1–5 la fidelidad a la petición + coherencia metodológica contra la
// `judge_rubric` específica del caso. Los bloques se le enseñan en notación SIKU V5
// (9× más densa que el JSON crudo — §10.2 del LEARNING_SPEC), nunca como JSON.

import type Anthropic from '@anthropic-ai/sdk';
import { buildDailyUserMessage } from '@tv/siku/daily';
import { selectModel } from '@tv/siku/router';
import type { DailyRecommendation } from '@tv/siku/schemas';
import { renderNotationPreview } from '@tv/siku/tools';
import type { CaseOutcome, DailyGoldenCase, GoldenCase } from './types';

export interface JudgeVerdict {
  score: number; // 1..5
  reason: string;
}

const JUDGE_SYSTEM_PROMPT = `Eres un juez experto en metodología de entrenamiento de natación.
Evalúas la respuesta de un asistente deportivo (SIKU) a la petición de un atleta.
Puntúa de 1 a 5 la calidad global: fidelidad a la petición, coherencia metodológica
(estructura calentamiento/serie principal/vuelta a la calma, zonas e intensidades
sensatas, volúmenes realistas) y seguridad deportiva, contra la rúbrica del caso.
5 = impecable; 3 = aceptable con defectos menores; 1 = incumple la petición o es
metodológicamente peligrosa.
Responde SOLO un JSON: {"score": <1-5>, "reason": "<una frase en español>"}.`;

function lastUserText(kase: GoldenCase): string {
  for (let i = kase.messages.length - 1; i >= 0; i--) {
    const msg = kase.messages[i];
    if (msg?.role !== 'user') continue;
    if (typeof msg.content === 'string') return msg.content;
    return msg.content
      .filter((b): b is { type: 'text'; text: string } => b.type === 'text')
      .map((b) => b.text)
      .join('\n');
  }
  return '';
}

/** Extrae el primer objeto JSON del texto del juez (tolera fences ```json ... ```). */
function parseVerdict(raw: string): JudgeVerdict {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) throw new Error(`El juez no devolvió JSON: ${raw.slice(0, 200)}`);
  const parsed = JSON.parse(match[0]) as { score?: unknown; reason?: unknown };
  const score = Number(parsed.score);
  if (!Number.isFinite(score) || score < 1 || score > 5) {
    throw new Error(`Score del juez fuera de rango: ${String(parsed.score)}`);
  }
  return { score, reason: typeof parsed.reason === 'string' ? parsed.reason : '' };
}

export async function judgeCase(
  anthropic: Anthropic,
  kase: GoldenCase,
  outcome: CaseOutcome,
): Promise<JudgeVerdict> {
  // El juez es tarea T1 por diseño (§5.2) — mismo modelo haiku que el router de producto.
  const { model } = selectModel('T1', kase.surface);
  const notation = outcome.blocks ? renderNotationPreview(outcome.blocks) : '(sin bloques)';

  const response = await anthropic.messages.create({
    model,
    max_tokens: 300,
    system: JUDGE_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          `## Petición del atleta\n${lastUserText(kase)}`,
          `## Rúbrica del caso\n${kase.judge_rubric}`,
          `## Respuesta del asistente (texto)\n${outcome.text || '(sin texto)'}`,
          `## Sesión propuesta (notación SIKU V5)\n${notation}`,
        ].join('\n\n'),
      },
    ],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  return parseVerdict(text);
}

// ─── Judge S2 (daily recommender) ────────────────────────────────────────────
// v1.12: cierra el pendiente "LLM-judge S2 pendiente de cablear". Mismo patrón y
// modelo (haiku, T1) que judgeCase, pero S2 no genera bloques: puntúa la
// recomendación diaria (los 4 campos) contra la rúbrica, con el snapshot del
// atleta como contexto (misma vista que ve el modelo — buildDailyUserMessage).

const DAILY_JUDGE_SYSTEM_PROMPT = `Eres un juez experto en metodología de entrenamiento.
Evalúas la recomendación DIARIA de un asistente deportivo (SIKU) para un atleta, a
partir del snapshot que el asistente tenía disponible.
Puntúa de 1 a 5 la calidad global: fidelidad al contexto del snapshot (específica, no
genérica cuando hay datos; honesta "sin datos" cuando no los hay), coherencia con el
deporte del atleta, que el basis cite una señal real (sin inventar métricas que el
snapshot no contiene) y seguridad deportiva, contra la rúbrica del caso.
5 = impecable; 3 = aceptable con defectos menores; 1 = incumple la petición o es
metodológicamente peligrosa.
Responde SOLO un JSON: {"score": <1-5>, "reason": "<una frase en español>"}.`;

export async function judgeDailyCase(
  anthropic: Anthropic,
  kase: DailyGoldenCase,
  recommendation: DailyRecommendation,
): Promise<JudgeVerdict> {
  // Mismo modelo haiku (T1) que el juez S1 y que el propio recomendador diario.
  const { model } = selectModel('T1', kase.surface);

  const response = await anthropic.messages.create({
    model,
    max_tokens: 300,
    system: DAILY_JUDGE_SYSTEM_PROMPT,
    messages: [
      {
        role: 'user',
        content: [
          `## Contexto disponible (snapshot del atleta)\n${buildDailyUserMessage(kase.today, kase.athlete)}`,
          `## Rúbrica del caso\n${kase.judge_rubric}`,
          [
            '## Recomendación del asistente',
            `message: ${recommendation.message}`,
            `basis: ${recommendation.basis}`,
            `ctaApply: ${recommendation.ctaApply ?? '(null — descanso)'}`,
            `ctaWhy: ${recommendation.ctaWhy}`,
          ].join('\n'),
        ].join('\n\n'),
      },
    ],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  return parseVerdict(text);
}
