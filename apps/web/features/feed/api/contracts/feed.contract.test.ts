// Tests de contrato — feed/feed.contract.ts
//
// La fixture feed.json es la respuesta `{ items, nextCursor }` que sirve MSW; debe
// parsear FeedResponseSchema sin tocar. Validamos golden + blindaje strict (a nivel
// de respuesta y de item). No hay request schema (el cursor es interfaz TS), así que
// no hay test de request.

import { describe, expect, it } from 'vitest';

import feedFixture from '../mocks/fixtures/feed.json';
import { FeedItemSchema, FeedResponseSchema } from './feed.contract';

describe('feed · feed.contract', () => {
  describe('FeedResponseSchema (golden)', () => {
    it('parsea la fixture feed.json ({ items, nextCursor }) sin lanzar', () => {
      expect(() => FeedResponseSchema.parse(feedFixture)).not.toThrow();
    });

    it('conserva todos los items de la fixture', () => {
      const parsed = FeedResponseSchema.parse(feedFixture);
      expect(parsed.items).toHaveLength(feedFixture.items.length);
    });
  });

  describe('strict', () => {
    it('rechaza un campo inesperado en la respuesta (`.strict()`)', () => {
      expect(() => FeedResponseSchema.parse({ ...feedFixture, __extra: 1 })).toThrow();
    });

    it('rechaza un campo inesperado en un item del feed (`.strict()`)', () => {
      const [firstItem] = feedFixture.items;
      expect(() => FeedItemSchema.parse({ ...firstItem, __extra: 1 })).toThrow();
    });
  });
});
