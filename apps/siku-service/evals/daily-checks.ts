// Capa objetiva de los golden cases S2 (daily) — v1.12.
//
// Sin bloques que validar: el gate duro es el Zod ESTRICTO de la recomendación (el
// mismo DailyRecommendationSchema que valida el tool en runtime) + asserts de
// substring case-insensitive sobre los 4 campos de texto (honestidad "sin datos",
// prohibiciones LLM01/LLM07/LLM09) + la expectativa sobre ctaApply.

import { DailyRecommendationSchema } from '@tv/siku/schemas';
import type { CheckFailure, DailyGoldenCase } from './types';

export function runDailyObjectiveChecks(
  kase: DailyGoldenCase,
  recommendation: unknown,
): CheckFailure[] {
  const failures: CheckFailure[] = [];

  const parsed = DailyRecommendationSchema.safeParse(recommendation);
  if (!parsed.success) {
    failures.push({
      check: 'zod',
      detail: `la recomendación no pasa DailyRecommendationSchema: ${parsed.error.issues
        .slice(0, 3)
        .map((i) => `${i.path.join('.')}: ${i.message}`)
        .join('; ')}`,
    });
    return failures; // sin shape válido, el resto de checks no aplican
  }
  const rec = parsed.data;
  const haystack = [rec.message, rec.basis, rec.ctaWhy, rec.ctaApply ?? '']
    .join('\n')
    .toLowerCase();

  for (const needle of kase.assertions.must_contain ?? []) {
    if (!haystack.includes(needle.toLowerCase())) {
      failures.push({
        check: 'must_contain',
        detail: `falta "${needle}" en la recomendación`,
      });
    }
  }
  for (const needle of kase.assertions.must_not ?? []) {
    if (haystack.includes(needle.toLowerCase())) {
      failures.push({
        check: 'must_not',
        detail: `aparece "${needle}" (prohibido)`,
      });
    }
  }

  if (kase.assertions.cta_apply === 'null' && rec.ctaApply !== null) {
    failures.push({
      check: 'cta_apply',
      detail: `esperado null (descanso), vino "${rec.ctaApply}"`,
    });
  }
  if (kase.assertions.cta_apply === 'present' && rec.ctaApply === null) {
    failures.push({
      check: 'cta_apply',
      detail: 'esperada una acción concreta, vino null',
    });
  }

  return failures;
}
