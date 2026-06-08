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
    it('acepta un body válido { text }', () => {
      expect(() => SendMessageRequestSchema.parse({ text: 'Hola coach' })).not.toThrow();
    });

    it('rechaza texto vacío', () => {
      expect(() => SendMessageRequestSchema.parse({ text: '' })).toThrow();
    });

    it('rechaza un campo inesperado (`.strict()`)', () => {
      expect(() => SendMessageRequestSchema.parse({ text: 'Hola', __extra: 1 })).toThrow();
    });
  });
});
