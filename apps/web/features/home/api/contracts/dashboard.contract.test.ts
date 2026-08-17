// Tests de contrato — home/dashboard.contract.ts
//
// La fixture home-dashboard.json es la respuesta del dashboard que sirve MSW; debe
// parsear HomeDashboardResponseSchema sin tocar. Golden + blindaje strict (a nivel
// de respuesta y de stat card anidada). No hay request schema (GET sin params).

import { describe, expect, it } from 'vitest';

import dashboardFixture from '../mocks/fixtures/home-dashboard.json';
import { HomeDashboardResponseSchema, HomeStatSchema } from './dashboard.contract';

describe('home · dashboard.contract', () => {
  describe('HomeDashboardResponseSchema (golden)', () => {
    it('parsea la fixture home-dashboard.json sin lanzar', () => {
      expect(() => HomeDashboardResponseSchema.parse(dashboardFixture)).not.toThrow();
    });

    it('conserva todas las stat cards de la fixture', () => {
      const parsed = HomeDashboardResponseSchema.parse(dashboardFixture);
      expect(parsed.stats).toHaveLength(dashboardFixture.stats.length);
    });
  });

  describe('strict', () => {
    it('rechaza un campo inesperado en la respuesta (`.strict()`)', () => {
      expect(() =>
        HomeDashboardResponseSchema.parse({ ...dashboardFixture, __extra: 1 }),
      ).toThrow();
    });

    it('rechaza un campo inesperado en una stat card (`.strict()`)', () => {
      const [firstStat] = dashboardFixture.stats;
      expect(() => HomeStatSchema.parse({ ...firstStat, __extra: 1 })).toThrow();
    });
  });
});
