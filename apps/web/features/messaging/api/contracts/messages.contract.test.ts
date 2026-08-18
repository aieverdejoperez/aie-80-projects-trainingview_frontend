// Tests de contrato — messaging/messages.contract.ts
//
// Fixture messages.json es un mapa { threadId: { messages: [...] } } (lo sirve el
// handler MSW por hilo); cada entrada cumple ThreadMessagesResponseSchema. Aquí
// validamos esa shape por hilo + el blindaje strict + el request de envío. La
// respuesta de read (MarkThreadRead) y el mensaje creado (POST) no tienen fixture
// → se construye el objeto válido mínimo en el propio test.

import { describe, expect, it } from 'vitest';

import messagesFixture from '../mocks/fixtures/messages.json';
import {
  MarkThreadReadResponseSchema,
  MessageSchema,
  SendMessageRequestSchema,
  ThreadMessagesResponseSchema,
  newClientMessageId,
} from './messages.contract';

const threadBuckets = Object.values(messagesFixture);

describe('messaging · messages.contract', () => {
  describe('ThreadMessagesResponseSchema (golden)', () => {
    it('parsea cada bucket de hilo de messages.json sin lanzar', () => {
      expect(threadBuckets.length).toBeGreaterThan(0);
      for (const bucket of threadBuckets) {
        expect(() => ThreadMessagesResponseSchema.parse(bucket)).not.toThrow();
      }
    });
  });

  describe('strict', () => {
    it('rechaza un campo inesperado en un mensaje (`.strict()`)', () => {
      const firstBucket = threadBuckets[0];
      if (!firstBucket) throw new Error('messages.json sin hilos');
      const [firstMessage] = firstBucket.messages;
      expect(() => MessageSchema.parse({ ...firstMessage, __extra: 1 })).toThrow();
    });

    it('rechaza un campo inesperado en la respuesta del hilo (`.strict()`)', () => {
      expect(() =>
        ThreadMessagesResponseSchema.parse({ ...threadBuckets[0], __extra: 1 }),
      ).toThrow();
    });
  });

  describe('MarkThreadReadResponseSchema', () => {
    it('acepta { ok: true } y rechaza un campo extra', () => {
      expect(() => MarkThreadReadResponseSchema.parse({ ok: true })).not.toThrow();
      expect(() => MarkThreadReadResponseSchema.parse({ ok: true, __extra: 1 })).toThrow();
    });
  });

  describe('SendMessageRequestSchema (request)', () => {
    it('acepta un body válido { clientMessageId, text }', () => {
      expect(() =>
        SendMessageRequestSchema.parse({
          clientMessageId: 'cmid-1',
          text: 'Hola coach',
        }),
      ).not.toThrow();
    });

    it('rechaza texto vacío', () => {
      expect(() =>
        SendMessageRequestSchema.parse({ clientMessageId: 'cmid-1', text: '' }),
      ).toThrow();
    });

    it('exige clientMessageId: sin él el backend no puede ser idempotente', () => {
      expect(() => SendMessageRequestSchema.parse({ text: 'Hola coach' })).toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() =>
        SendMessageRequestSchema.parse({
          clientMessageId: 'cmid-1',
          text: 'Hola',
          __extra: 1,
        }),
      ).toThrow();
    });
  });

  describe('newClientMessageId', () => {
    it('genera ids distintos en llamadas sucesivas', () => {
      expect(newClientMessageId()).not.toBe(newClientMessageId());
    });
  });

  describe('paginación', () => {
    it('tolera una respuesta sin cursores (backend que aún no pagina)', () => {
      const bucket = threadBuckets[0];
      if (!bucket) throw new Error('messages.json sin hilos');
      const parsed = ThreadMessagesResponseSchema.parse(bucket);
      // Defaults del contrato: sin paginación explícita, no hay más histórico.
      expect(parsed.nextCursor).toBeNull();
      expect(parsed.hasMore).toBe(false);
    });

    it('acepta cursor + hasMore cuando el backend sí pagina', () => {
      const bucket = threadBuckets[0];
      if (!bucket) throw new Error('messages.json sin hilos');
      const parsed = ThreadMessagesResponseSchema.parse({
        ...bucket,
        nextCursor: 'msg-abc',
        hasMore: true,
      });
      expect(parsed.nextCursor).toBe('msg-abc');
      expect(parsed.hasMore).toBe(true);
    });
  });

  describe('clientMessageId en el mensaje', () => {
    it('por defecto es null cuando el servidor no lo manda', () => {
      const bucket = threadBuckets[0];
      if (!bucket) throw new Error('messages.json sin hilos');
      const [first] = bucket.messages;
      expect(MessageSchema.parse(first).clientMessageId).toBeNull();
    });

    it('conserva el eco cuando el servidor sí lo manda', () => {
      const bucket = threadBuckets[0];
      if (!bucket) throw new Error('messages.json sin hilos');
      const [first] = bucket.messages;
      expect(MessageSchema.parse({ ...first, clientMessageId: 'cmid-9' }).clientMessageId).toBe(
        'cmid-9',
      );
    });
  });
});
