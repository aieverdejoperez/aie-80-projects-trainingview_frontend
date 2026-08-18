// Golden-parse del contrato S2 daily (checklist §6.0.4): la fixture del mock MSW debe
// parsear con el MISMO schema que usa el cliente (SikuDailyResponseSchema, compartido
// vía @tv/siku/schemas) — si el contrato y el mock driftean, esto revienta en CI.

import { SikuDailyResponseSchema } from '@tv/siku-contracts';
import { describe, expect, it } from 'vitest';
import dailyRecommendationFx from './mocks/fixtures/daily-recommendation.json';

describe('siku daily contract — fixture golden (SIKU_SPEC.md §4.2)', () => {
  it('golden: daily-recommendation parses without throwing', () => {
    expect(() => SikuDailyResponseSchema.parse(dailyRecommendationFx)).not.toThrow();
  });

  it('variante día de descanso: ctaApply null es válido (§4.2)', () => {
    expect(() =>
      SikuDailyResponseSchema.parse({
        ...dailyRecommendationFx,
        ctaApply: null,
      }),
    ).not.toThrow();
  });

  it('strict: rechaza claves extra (contrato cerrado)', () => {
    expect(() =>
      SikuDailyResponseSchema.parse({
        ...dailyRecommendationFx,
        __extra: true,
      }),
    ).toThrow();
  });

  it('model_tier solo admite T1|cached (§4.2)', () => {
    expect(() =>
      SikuDailyResponseSchema.parse({
        ...dailyRecommendationFx,
        model_tier: 'T3',
      }),
    ).toThrow();
    expect(() =>
      SikuDailyResponseSchema.parse({
        ...dailyRecommendationFx,
        model_tier: 'cached',
      }),
    ).not.toThrow();
  });
});
