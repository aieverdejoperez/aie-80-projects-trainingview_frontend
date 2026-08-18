// Test de CONTRATO — account/subscription.contract.ts (plan + facturas + acciones).
//
// FE-first (transport-mock). subscription.json lleva `_mock_id` que el handler quita con
// stripMeta() antes de responder → aquí replicamos stripMeta para validar la shape servida.
//
//  · golden — stripMeta(subscription.json) parsea SubscriptionDetailSchema; subscription
//             parsea SubscriptionSchema; cada factura parsea InvoiceSchema.
//  · strict — clave extra lanza (detalle, subscription, factura).
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import subscriptionFixture from '../mocks/fixtures/subscription.json';
import {
  InvoiceSchema,
  SubscriptionDetailSchema,
  SubscriptionSchema,
} from './subscription.contract';

function stripMeta<T extends Record<string, unknown>>(obj: T): Omit<T, '_mock_id' | '_contract'> {
  const { _mock_id, _contract, ...rest } = obj;
  return rest;
}

const subscriptionServed = stripMeta(subscriptionFixture);

describe('contrato account/subscription', () => {
  it('golden: stripMeta(subscription.json) parsea SubscriptionDetailSchema', () => {
    expect(() => SubscriptionDetailSchema.parse(subscriptionServed)).not.toThrow();
  });

  it('golden: la subscription parsea SubscriptionSchema', () => {
    const parsed = SubscriptionDetailSchema.parse(subscriptionServed);
    expect(() => SubscriptionSchema.parse(parsed.subscription)).not.toThrow();
  });

  it('golden: cada factura parsea InvoiceSchema', () => {
    const parsed = SubscriptionDetailSchema.parse(subscriptionServed);
    expect(parsed.invoices.length).toBeGreaterThan(0);
    for (const invoice of parsed.invoices) {
      expect(() => InvoiceSchema.parse(invoice)).not.toThrow();
    }
  });

  it('strict: una clave extra en el detalle lanza', () => {
    const valid = SubscriptionDetailSchema.parse(subscriptionServed);
    expect(() => SubscriptionDetailSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en la subscription lanza', () => {
    const { subscription } = SubscriptionDetailSchema.parse(subscriptionServed);
    expect(() => SubscriptionSchema.parse({ ...subscription, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en una factura lanza', () => {
    const invoice = SubscriptionDetailSchema.parse(subscriptionServed).invoices[0];
    expect(() => InvoiceSchema.parse({ ...invoice, __extra: 1 })).toThrow();
  });

  it('rechaza un plan fuera del enum de SKUs', () => {
    const { subscription } = SubscriptionDetailSchema.parse(subscriptionServed);
    expect(() => SubscriptionSchema.parse({ ...subscription, plan: 'enterprise' })).toThrow();
  });
});
