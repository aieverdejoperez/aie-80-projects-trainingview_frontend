// Test de CONTRATO — train-link/payments (pagos + saldo).
//
// Respuesta envuelta con array + escalar (balanceCents). Verifica golden parse +
// parse de cada pago + `.strict()`. LEAN, sin red/MSW/providers.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/payments.json';
import { PaymentSchema, PaymentsResponseSchema } from './payments.contract';

describe('contrato train-link/payments', () => {
  it('golden: el fixture parsea PaymentsResponseSchema sin lanzar', () => {
    expect(() => PaymentsResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada pago del fixture parsea PaymentSchema', () => {
    const parsed = PaymentsResponseSchema.parse(fixture);
    for (const payment of parsed.payments) {
      expect(() => PaymentSchema.parse(payment)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = PaymentsResponseSchema.parse(fixture);
    expect(() => PaymentsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en un pago lanza', () => {
    const payment = PaymentsResponseSchema.parse(fixture).payments[0];
    expect(() => PaymentSchema.parse({ ...payment, __extra: 1 })).toThrow();
  });
});
