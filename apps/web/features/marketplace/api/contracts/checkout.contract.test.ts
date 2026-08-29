// Tests de contrato — marketplace/checkout.contract.ts
//   confirmar compra → CheckoutResponseSchema   · fixture checkout.json
//   body de checkout → CheckoutRequestSchema     · request (paymentMethodId opcional)
//
// Golden + strict + request schema. El request admite body vacío {} (paymentMethodId
// es opcional) y un body con paymentMethodId.

import { describe, expect, it } from 'vitest';

import checkoutFixture from '../mocks/fixtures/checkout.json';
import { CheckoutRequestSchema, CheckoutResponseSchema } from './checkout.contract';

describe('marketplace · checkout.contract', () => {
  describe('CheckoutResponseSchema (golden)', () => {
    it('parsea la fixture checkout.json sin lanzar', () => {
      expect(() => CheckoutResponseSchema.parse(checkoutFixture)).not.toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() => CheckoutResponseSchema.parse({ ...checkoutFixture, __extra: 1 })).toThrow();
    });
  });

  describe('CheckoutRequestSchema (request)', () => {
    it('acepta body vacío {} (paymentMethodId es opcional)', () => {
      expect(() => CheckoutRequestSchema.parse({})).not.toThrow();
    });

    it('acepta { paymentMethodId }', () => {
      expect(() => CheckoutRequestSchema.parse({ paymentMethodId: 'pm-1' })).not.toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() => CheckoutRequestSchema.parse({ __extra: 1 })).toThrow();
    });
  });
});
