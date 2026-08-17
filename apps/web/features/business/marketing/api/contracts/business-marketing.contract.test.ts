// Test de CONTRATO — business/marketing (campañas + código de referido).
//
// Respuesta de objeto directo con array anidado. Verifica golden parse + parse
// de cada campaña + `.strict()`. LEAN, sin red/MSW/providers.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/business-marketing.json';
import { BusinessMarketingSchema, MarketingCampaignSchema } from './business-marketing.contract';

describe('contrato business/marketing', () => {
  it('golden: el fixture parsea BusinessMarketingSchema sin lanzar', () => {
    expect(() => BusinessMarketingSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada campaña del fixture parsea MarketingCampaignSchema', () => {
    const parsed = BusinessMarketingSchema.parse(fixture);
    for (const campaign of parsed.campaigns) {
      expect(() => MarketingCampaignSchema.parse(campaign)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = BusinessMarketingSchema.parse(fixture);
    expect(() => BusinessMarketingSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en una campaña lanza', () => {
    const campaign = BusinessMarketingSchema.parse(fixture).campaigns[0];
    expect(() => MarketingCampaignSchema.parse({ ...campaign, __extra: 1 })).toThrow();
  });
});
