// Tests de contrato — marketplace/products.contract.ts
//   listado  → ProductsResponseSchema       · fixture products.json
//   detalle  → ProductDetailResponseSchema  · un producto de la fixture
//
// Golden + blindaje strict. No hay request schema (ProductsRequest es interfaz TS).

import { describe, expect, it } from 'vitest';

import productsFixture from '../mocks/fixtures/products.json';
import {
  ProductDetailResponseSchema,
  ProductSchema,
  ProductsResponseSchema,
} from './products.contract';

describe('marketplace · products.contract', () => {
  describe('ProductsResponseSchema (golden)', () => {
    it('parsea la fixture products.json ({ products, categories }) sin lanzar', () => {
      expect(() => ProductsResponseSchema.parse(productsFixture)).not.toThrow();
    });

    it('conserva todos los productos de la fixture', () => {
      const parsed = ProductsResponseSchema.parse(productsFixture);
      expect(parsed.products).toHaveLength(productsFixture.products.length);
    });
  });

  describe('ProductDetailResponseSchema (golden — un producto)', () => {
    it('parsea un producto individual de la fixture sin lanzar', () => {
      const [firstProduct] = productsFixture.products;
      expect(() => ProductDetailResponseSchema.parse(firstProduct)).not.toThrow();
    });
  });

  describe('strict', () => {
    it('rechaza un campo inesperado en la respuesta de listado (`.strict()`)', () => {
      expect(() => ProductsResponseSchema.parse({ ...productsFixture, __extra: 1 })).toThrow();
    });

    it('rechaza un campo inesperado en un producto (`.strict()`)', () => {
      const [firstProduct] = productsFixture.products;
      expect(() => ProductSchema.parse({ ...firstProduct, __extra: 1 })).toThrow();
    });
  });
});
