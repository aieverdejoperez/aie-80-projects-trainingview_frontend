// Tests de la bandeja de salida del chat.
//
// `mergeOutbox` es la regla más fácil de romper de toda la pantalla: si falla por un
// lado se duplican mensajes, y si falla por el otro desaparece lo que el usuario
// acaba de escribir. Es pura, así que sale barata de blindar aquí.

import { describe, expect, it } from 'vitest';

import type { Message } from '../api/contracts/messages.contract';
import { type OutboxEntry, mergeOutbox, outboxEntryToMessage, pruneConfirmed } from './outbox';

function serverMessage(overrides: Partial<Message> = {}): Message {
  return {
    id: 'msg-1',
    threadId: 'thr-1',
    senderId: 'usr-peer',
    clientMessageId: null,
    authorKind: 'peer',
    authorName: 'Ana',
    authorInitials: 'AS',
    kind: 'text',
    text: 'Hola',
    sentAtUtc: '2026-08-06T10:00:00.000Z',
    ...overrides,
  };
}

function entry(overrides: Partial<OutboxEntry> = {}): OutboxEntry {
  return {
    clientMessageId: 'cmid-1',
    threadId: 'thr-1',
    text: 'Voy a llegar tarde',
    attachment: null,
    createdAtUtc: '2026-08-06T10:05:00.000Z',
    state: 'sending',
    ...overrides,
  };
}

describe('messaging · outbox', () => {
  describe('mergeOutbox', () => {
    it('ordena por fecha de envío el histórico y lo pendiente', () => {
      const merged = mergeOutbox(
        [
          serverMessage({ id: 'msg-2', sentAtUtc: '2026-08-06T10:02:00.000Z' }),
          serverMessage({ id: 'msg-1', sentAtUtc: '2026-08-06T10:00:00.000Z' }),
        ],
        [entry()],
        'thr-1',
      );
      expect(merged.map((m) => m.id)).toEqual(['msg-1', 'msg-2', 'local:cmid-1']);
    });

    it('descarta la entrada local cuando el servidor ya trae su clientMessageId', () => {
      const merged = mergeOutbox(
        [
          serverMessage({
            id: 'msg-9',
            authorKind: 'me',
            clientMessageId: 'cmid-1',
          }),
        ],
        [entry()],
        'thr-1',
      );
      // Un solo mensaje: el confirmado. Sin esto la burbuja se duplicaría al confirmar.
      expect(merged).toHaveLength(1);
      expect(merged[0]?.id).toBe('msg-9');
      expect(merged[0]?.pending).toBe(false);
    });

    it('mantiene un envío fallido para que se pueda reintentar', () => {
      const merged = mergeOutbox([], [entry({ state: 'failed' })], 'thr-1');
      expect(merged).toHaveLength(1);
      expect(merged[0]?.deliveryState).toBe('failed');
      expect(merged[0]?.pending).toBe(true);
    });

    it('no cuela en un hilo lo pendiente de otro', () => {
      const merged = mergeOutbox([], [entry({ threadId: 'thr-otro' })], 'thr-1');
      expect(merged).toHaveLength(0);
    });

    it('marca leído lo mío sólo cuando hay readAtUtc', () => {
      const [sent, read] = mergeOutbox(
        [
          serverMessage({
            id: 'a',
            authorKind: 'me',
            sentAtUtc: '2026-08-06T10:00:00.000Z',
          }),
          serverMessage({
            id: 'b',
            authorKind: 'me',
            sentAtUtc: '2026-08-06T10:01:00.000Z',
            readAtUtc: '2026-08-06T10:02:00.000Z',
          }),
        ],
        [],
        'thr-1',
      );
      expect(sent?.deliveryState).toBe('sent');
      expect(read?.deliveryState).toBe('read');
    });

    it('es estable: dos llamadas iguales dan el mismo orden', () => {
      const server = [
        serverMessage({ id: 'b', sentAtUtc: '2026-08-06T10:00:00.000Z' }),
        serverMessage({ id: 'a', sentAtUtc: '2026-08-06T10:00:00.000Z' }),
      ];
      const first = mergeOutbox(server, [], 'thr-1').map((m) => m.id);
      const second = mergeOutbox(server, [], 'thr-1').map((m) => m.id);
      expect(first).toEqual(second);
    });
  });

  describe('outboxEntryToMessage', () => {
    it('marca el id como local para que no pueda confundirse con uno de servidor', () => {
      expect(outboxEntryToMessage(entry()).id).toBe('local:cmid-1');
    });

    it('deriva el tipo del adjunto', () => {
      const voice = outboxEntryToMessage(
        entry({
          attachment: {
            kind: 'voice',
            name: 'Nota de voz',
            metaLabel: '',
            uploadId: null,
            durationSec: 65,
          },
        }),
      );
      expect(voice.kind).toBe('voice');
      expect(voice.voice?.durationLabel).toBe('1:05');
    });
  });

  describe('pruneConfirmed', () => {
    it('quita sólo lo que el servidor ya confirmó', () => {
      const outbox = [entry({ clientMessageId: 'cmid-1' }), entry({ clientMessageId: 'cmid-2' })];
      const pruned = pruneConfirmed(outbox, [serverMessage({ clientMessageId: 'cmid-1' })]);
      expect(pruned.map((e) => e.clientMessageId)).toEqual(['cmid-2']);
    });
  });
});
