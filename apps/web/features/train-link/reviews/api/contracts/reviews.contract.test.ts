// Test de CONTRATO — train-link/reviews (listado + crear reseña).
//
// Verifica golden parse del listado + parse de cada Review + `.strict()`, el
// request schema de creación (válido/inválido) y el response de mutación. LEAN.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/reviews.json';
import {
  CreateReviewRequestSchema,
  CreateReviewResponseSchema,
  ReviewSchema,
  ReviewsResponseSchema,
} from './reviews.contract';

describe('contrato train-link/reviews', () => {
  it('golden: el fixture parsea ReviewsResponseSchema sin lanzar', () => {
    expect(() => ReviewsResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada reseña del fixture parsea ReviewSchema', () => {
    const parsed = ReviewsResponseSchema.parse(fixture);
    for (const review of parsed.reviews) {
      expect(() => ReviewSchema.parse(review)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = ReviewsResponseSchema.parse(fixture);
    expect(() => ReviewsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en una reseña lanza', () => {
    const review = ReviewsResponseSchema.parse(fixture).reviews[0];
    expect(() => ReviewSchema.parse({ ...review, __extra: 1 })).toThrow();
  });

  it('request: un body de creación válido parsea CreateReviewRequestSchema', () => {
    expect(() =>
      CreateReviewRequestSchema.parse({
        coachId: 'coach-marc-vidal',
        rating: 5,
        comment: 'Gran planificación.',
      }),
    ).not.toThrow();
  });

  it('request: un rating fuera de rango (0–6) lanza', () => {
    const base = { coachId: 'coach-marc-vidal' };
    expect(() => CreateReviewRequestSchema.parse({ ...base, rating: 0 })).toThrow();
    expect(() => CreateReviewRequestSchema.parse({ ...base, rating: 6 })).toThrow();
  });

  it('request: una clave extra en el body de creación lanza', () => {
    expect(() =>
      CreateReviewRequestSchema.parse({
        coachId: 'coach-marc-vidal',
        rating: 4,
        __extra: 1,
      }),
    ).toThrow();
  });

  it('mutación: el response de creación parsea una reseña (CreateReviewResponseSchema)', () => {
    const review = ReviewsResponseSchema.parse(fixture).reviews[0];
    expect(() => CreateReviewResponseSchema.parse(review)).not.toThrow();
  });
});
