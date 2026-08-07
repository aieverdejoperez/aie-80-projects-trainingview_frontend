// Test de CONTRATO — business/dashboard (pulso del negocio).
//
// Respuesta de objeto directo (no envuelta). Verifica que el fixture parsea el
// response schema, que las colecciones nuevas (cobros vencidos, renovaciones,
// actividad) parsean sus schemas, y que `.strict()` corta claves extra.
// LEAN, sin red/MSW/providers.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/business-dashboard.json';
import {
  ActivityItemSchema,
  BusinessDashboardSchema,
  OverduePaymentSchema,
  RemindPaymentResponseSchema,
  RevenueTrendPointSchema,
  UpcomingRenewalSchema,
} from './business-dashboard.contract';

describe('contrato business/dashboard', () => {
  it('golden: el fixture parsea BusinessDashboardSchema sin lanzar', () => {
    expect(() => BusinessDashboardSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada punto de tendencia parsea RevenueTrendPointSchema', () => {
    const parsed = BusinessDashboardSchema.parse(fixture);
    for (const point of parsed.revenueTrend) {
      expect(() => RevenueTrendPointSchema.parse(point)).not.toThrow();
    }
  });

  it('golden: cada cobro vencido parsea OverduePaymentSchema', () => {
    const parsed = BusinessDashboardSchema.parse(fixture);
    expect(parsed.overduePayments.length).toBeGreaterThan(0);
    for (const payment of parsed.overduePayments) {
      expect(() => OverduePaymentSchema.parse(payment)).not.toThrow();
    }
  });

  it('golden: cada renovación parsea UpcomingRenewalSchema', () => {
    const parsed = BusinessDashboardSchema.parse(fixture);
    expect(parsed.upcomingRenewals.length).toBeGreaterThan(0);
    for (const renewal of parsed.upcomingRenewals) {
      expect(() => UpcomingRenewalSchema.parse(renewal)).not.toThrow();
    }
  });

  it('golden: cada evento de actividad parsea ActivityItemSchema', () => {
    const parsed = BusinessDashboardSchema.parse(fixture);
    expect(parsed.recentActivity.length).toBeGreaterThan(0);
    for (const item of parsed.recentActivity) {
      expect(() => ActivityItemSchema.parse(item)).not.toThrow();
    }
  });

  it('semántica: los cobros vencidos vienen del más antiguo al más reciente', () => {
    const { overduePayments } = BusinessDashboardSchema.parse(fixture);
    const days = overduePayments.map((p) => p.daysOverdue);
    expect([...days].sort((a, b) => b - a)).toEqual(days);
  });

  it('semántica: las renovaciones vienen ordenadas por fecha ascendente', () => {
    const { upcomingRenewals } = BusinessDashboardSchema.parse(fixture);
    const days = upcomingRenewals.map((r) => r.daysUntil);
    expect([...days].sort((a, b) => a - b)).toEqual(days);
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = BusinessDashboardSchema.parse(fixture);
    expect(() => BusinessDashboardSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: un punto de tendencia con mes mal formado lanza', () => {
    expect(() =>
      RevenueTrendPointSchema.parse({
        month: '2026-1',
        amountCents: 1000,
        newClients: 0,
        churnedClients: 0,
      }),
    ).toThrow();
  });

  it('strict: un evento de actividad con kind desconocido lanza', () => {
    const item = BusinessDashboardSchema.parse(fixture).recentActivity[0];
    expect(() => ActivityItemSchema.parse({ ...item, kind: 'refund' })).toThrow();
  });

  it('respuesta de reclamación: acuse válido pasa y una clave extra lanza', () => {
    const ack = { paymentId: 'pay_118', remindedAtUtc: '2026-08-07T09:00:00+00:00' };
    expect(() => RemindPaymentResponseSchema.parse(ack)).not.toThrow();
    expect(() => RemindPaymentResponseSchema.parse({ ...ack, __extra: 1 })).toThrow();
  });
});
