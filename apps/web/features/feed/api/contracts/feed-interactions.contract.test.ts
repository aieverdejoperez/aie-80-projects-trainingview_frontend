// Tests de contrato — feed/feed-interactions.contract.ts
//   like (POST)     → FeedLikeResponseSchema        · fixture feed-like.json
//   comment (POST)  → FeedCommentSchema             · fixture feed-comment-created.json
//   comments (GET)  → FeedCommentsResponseSchema    · fixture feed-comments.json
//   comment request → FeedCommentRequestSchema      · construido en el test
//
// Golden por fixture + blindaje strict + request schema del comentario.

import { describe, expect, it } from 'vitest';

import commentCreatedFixture from '../mocks/fixtures/feed-comment-created.json';
import commentsFixture from '../mocks/fixtures/feed-comments.json';
import likeFixture from '../mocks/fixtures/feed-like.json';
import {
  FeedCommentRequestSchema,
  FeedCommentSchema,
  FeedCommentsResponseSchema,
  FeedLikeResponseSchema,
} from './feed-interactions.contract';

describe('feed · feed-interactions.contract', () => {
  describe('FeedLikeResponseSchema (golden)', () => {
    it('parsea la fixture feed-like.json sin lanzar', () => {
      expect(() => FeedLikeResponseSchema.parse(likeFixture)).not.toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() => FeedLikeResponseSchema.parse({ ...likeFixture, __extra: 1 })).toThrow();
    });
  });

  describe('FeedCommentSchema (golden — comentario creado)', () => {
    it('parsea la fixture feed-comment-created.json sin lanzar', () => {
      expect(() => FeedCommentSchema.parse(commentCreatedFixture)).not.toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() => FeedCommentSchema.parse({ ...commentCreatedFixture, __extra: 1 })).toThrow();
    });
  });

  describe('FeedCommentsResponseSchema (golden)', () => {
    it('parsea la fixture feed-comments.json ({ comments }) sin lanzar', () => {
      expect(() => FeedCommentsResponseSchema.parse(commentsFixture)).not.toThrow();
    });

    it('conserva todos los comentarios de la fixture', () => {
      const parsed = FeedCommentsResponseSchema.parse(commentsFixture);
      expect(parsed.comments).toHaveLength(commentsFixture.comments.length);
    });

    it('rechaza un campo inesperado en la respuesta (`.strict()`)', () => {
      expect(() => FeedCommentsResponseSchema.parse({ ...commentsFixture, __extra: 1 })).toThrow();
    });
  });

  describe('FeedCommentRequestSchema (request)', () => {
    it('acepta un body válido { text }', () => {
      expect(() => FeedCommentRequestSchema.parse({ text: 'Buen ritmo!' })).not.toThrow();
    });

    it('rechaza texto vacío', () => {
      expect(() => FeedCommentRequestSchema.parse({ text: '' })).toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() => FeedCommentRequestSchema.parse({ text: 'Hola', __extra: 1 })).toThrow();
    });
  });
});
