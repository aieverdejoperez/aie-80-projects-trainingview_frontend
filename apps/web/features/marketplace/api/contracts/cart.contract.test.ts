// Tests de contrato — marketplace/cart.contract.ts
//   estado del carrito → CartResponseSchema          · fixture cart.json
//   añadir línea       → AddCartItemRequestSchema     · request, construido en test
//   cambiar cantidad   → UpdateCartItemRequestSchema  · request, construido en test
//
// Las mutaciones (add/update/remove) devuelven el carrito completo → mismo
// CartResponseSchema que la fixture. Golden + strict + ambos request schemas.

import { describe, expect, it } from 'vitest';

import cartFixture from '../mocks/fixtures/cart.json';
import {
  AddCartItemRequestSchema,
  CartItemSchema,
  CartResponseSchema,
  UpdateCartItemRequestSchema,
} from './cart.contract';

describe('marketplace · cart.contract', () => {
  describe('CartResponseSchema (golden)', () => {
    it('parsea la fixture cart.json ({ items, subtotalCents, currency }) sin lanzar', () => {
      expect(() => CartResponseSchema.parse(cartFixture)).not.toThrow();
    });

    it('conserva todas las líneas de la fixture', () => {
      const parsed = CartResponseSchema.parse(cartFixture);
      expect(parsed.items).toHaveLength(cartFixture.items.length);
    });
  });

  describe('strict', () => {
    it('rechaza un campo inesperado en la respuesta (`.strict()`)', () => {
      expect(() => CartResponseSchema.parse({ ...cartFixture, __extra: 1 })).toThrow();
    });

    it('rechaza un campo inesperado en una línea del carrito (`.strict()`)', () => {
      const [firstItem] = cartFixture.items;
      expect(() => CartItemSchema.parse({ ...firstItem, __extra: 1 })).toThrow();
    });
  });

  describe('AddCartItemRequestSchema (request)', () => {
    it('acepta un body válido { productId, quantity }', () => {
      expect(() =>
        AddCartItemRequestSchema.parse({ productId: 'prod-1', quantity: 1 }),
      ).not.toThrow();
    });

    it('rechaza quantity < 1', () => {
      expect(() => AddCartItemRequestSchema.parse({ productId: 'prod-1', quantity: 0 })).toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() =>
        AddCartItemRequestSchema.parse({
          productId: 'prod-1',
          quantity: 1,
          __extra: 1,
        }),
      ).toThrow();
    });
  });

  describe('UpdateCartItemRequestSchema (request)', () => {
    it('acepta un body válido { quantity }', () => {
      expect(() => UpdateCartItemRequestSchema.parse({ quantity: 3 })).not.toThrow();
    });

    it('rechaza quantity no entero', () => {
      expect(() => UpdateCartItemRequestSchema.parse({ quantity: 1.5 })).toThrow();
    });
  });
});
