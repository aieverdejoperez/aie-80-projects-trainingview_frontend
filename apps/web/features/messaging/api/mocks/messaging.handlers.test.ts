// Test de MOCKS + CONTRATO — mensajería (R010).
//
// El mock de mensajería no es un devolvedor de JSON: implementa la SEMÁNTICA que el
// backend tendrá que implementar. Este test es la forma de decir "esto es lo que
// significa cumplir el contrato", y sirve igual de bien para validar el backend real
// el día que exista: son las mismas aserciones contra los mismos endpoints.
//
// Lo que se fija aquí:
//  · paginación hacia atrás por cursor (`before`), sin solapes ni huecos;
//  · IDEMPOTENCIA: repetir un POST con el mismo `clientMessageId` NO duplica;
//  · el `clientMessageId` viaja de vuelta (es lo que reconcilia la burbuja optimista);
//  · un cursor inválido no revienta, se degrada a "última página".
//
// Patrón: server msw/node por archivo + imports dinámicos tras fijar la base URL
// (handlers y apiClient la resuelven al cargar el módulo). Igual que
// features/user-profile/api/mocks/zones.handlers.test.ts.

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

type MessagesContract = typeof import('../contracts/messages.contract');
type ThreadsContract = typeof import('../contracts/threads.contract');
let messages: MessagesContract;
let threads: ThreadsContract;
let firstThreadId: string;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { messagingHandlers } = await import('./messaging.handlers');
  messages = await import('../contracts/messages.contract');
  threads = await import('../contracts/threads.contract');
  server.use(...messagingHandlers);
  server.listen({ onUnhandledRequest: 'error' });

  const list = await threads.getThreads();
  const first = list[0];
  if (!first) throw new Error('fixture de hilos vacío');
  firstThreadId = first.id;
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

describe('messaging · handlers MSW (spec ejecutable del backend)', () => {
  describe('GET threads', () => {
    it('devuelve hilos que cumplen el contrato', async () => {
      const list = await threads.getThreads();
      expect(list.length).toBeGreaterThan(0);
      expect(() => threads.ThreadsResponseSchema.parse(list)).not.toThrow();
    });
  });

  describe('GET messages — paginación hacia atrás', () => {
    it('la primera página trae los mensajes MÁS RECIENTES, en orden ascendente', async () => {
      const page = await messages.getThreadMessages(firstThreadId, { limit: 3 });
      expect(page.messages.length).toBeLessThanOrEqual(3);

      const dates = page.messages.map((m) => m.sentAtUtc);
      expect([...dates].sort()).toEqual(dates);
    });

    it('`before` devuelve lo estrictamente anterior: ni solapes ni huecos', async () => {
      const all = await messages.getThreadMessages(firstThreadId, { limit: 100 });
      if (all.messages.length < 3) return; // hilo demasiado corto para partirlo

      const firstPage = await messages.getThreadMessages(firstThreadId, { limit: 2 });
      expect(firstPage.hasMore).toBe(true);
      expect(firstPage.nextCursor).toBe(firstPage.messages[0]?.id);

      const older = await messages.getThreadMessages(firstThreadId, {
        limit: 2,
        before: firstPage.nextCursor,
      });

      const firstIds = new Set(firstPage.messages.map((m) => m.id));
      const olderIds = older.messages.map((m) => m.id);
      // Sin solape…
      expect(olderIds.some((id) => firstIds.has(id))).toBe(false);
      // …y contiguas: la unión reproduce la cola del histórico completo.
      const expected = all.messages.slice(-(older.messages.length + firstPage.messages.length));
      expect([...olderIds, ...firstPage.messages.map((m) => m.id)]).toEqual(
        expected.map((m) => m.id),
      );
    });

    it('hasMore=false y nextCursor=null cuando ya no queda histórico', async () => {
      const all = await messages.getThreadMessages(firstThreadId, { limit: 500 });
      expect(all.hasMore).toBe(false);
      expect(all.nextCursor).toBeNull();
    });

    it('un cursor que ya no existe se degrada a la última página, no a un 500', async () => {
      const page = await messages.getThreadMessages(firstThreadId, { before: 'msg-inexistente' });
      expect(page.messages.length).toBeGreaterThan(0);
    });

    it('404 en un hilo que no existe', async () => {
      await expect(messages.getThreadMessages('thr-no-existe')).rejects.toThrow();
    });
  });

  describe('POST messages — idempotencia por clientMessageId', () => {
    it('devuelve el mensaje creado con el clientMessageId de vuelta', async () => {
      const clientMessageId = messages.newClientMessageId();
      const created = await messages.postMessage(firstThreadId, {
        clientMessageId,
        text: 'Nos vemos en la piscina',
      });
      expect(created.clientMessageId).toBe(clientMessageId);
      expect(created.authorKind).toBe('me');
      expect(() => messages.MessageSchema.parse(created)).not.toThrow();
    });

    it('el mensaje enviado aparece en el histórico', async () => {
      const clientMessageId = messages.newClientMessageId();
      await messages.postMessage(firstThreadId, { clientMessageId, text: 'Voy de camino' });

      const page = await messages.getThreadMessages(firstThreadId, { limit: 500 });
      expect(page.messages.some((m) => m.clientMessageId === clientMessageId)).toBe(true);
    });

    it('REINTENTAR con el mismo clientMessageId NO crea un segundo mensaje', async () => {
      const clientMessageId = messages.newClientMessageId();
      const body = { clientMessageId, text: 'Mensaje reintentado' };

      const first = await messages.postMessage(firstThreadId, body);
      const retry = await messages.postMessage(firstThreadId, body);

      // Mismo recurso, no uno nuevo.
      expect(retry.id).toBe(first.id);

      const page = await messages.getThreadMessages(firstThreadId, { limit: 500 });
      const matches = page.messages.filter((m) => m.clientMessageId === clientMessageId);
      expect(matches).toHaveLength(1);
    });

    it('rechaza un envío sin texto ni adjunto antes de salir a la red', async () => {
      await expect(
        messages.postMessage(firstThreadId, {
          clientMessageId: messages.newClientMessageId(),
          text: '   ',
        }),
      ).rejects.toThrow();
    });
  });

  // Lo que fija este bloque es la diferencia entre "abrir la conversación con alguien"
  // y "crear una conversación". Un backend que devuelva 201 siempre pasaría el primer
  // test y fallaría los dos siguientes, que son los que importan: pulsar "Mensaje" dos
  // veces no puede dejar al entrenador con dos hilos abiertos con la misma persona.
  describe('POST threads — abrir conversación (buscar-o-crear)', () => {
    it('devuelve 200 y el hilo EXISTENTE cuando ya hay conversación con esa persona', async () => {
      const list = await threads.getThreads();
      const dm = list.find((t) => t.kind === 'dm');
      if (!dm) throw new Error('la fixture no tiene ningún hilo 1:1');

      const { thread, created } = await threads.openThread({ participantId: dm.participant.id });

      expect(created).toBe(false);
      expect(thread.id).toBe(dm.id);
      expect(() => threads.ThreadSchema.parse(thread)).not.toThrow();
    });

    it('crea (201) un hilo VACÍO cuando no había conversación con esa persona', async () => {
      const { thread, created } = await threads.openThread({ participantId: 'ath-marta-ruiz' });

      expect(created).toBe(true);
      expect(thread.kind).toBe('dm');
      // Vacío de verdad: sin último mensaje y sin no leídos.
      expect(thread.lastMessage).toBeNull();
      expect(thread.unreadCount).toBe(0);
      expect(() => threads.ThreadSchema.parse(thread)).not.toThrow();
    });

    it('IDEMPOTENTE por participante: la segunda llamada devuelve el MISMO hilo con 200', async () => {
      const participantId = 'ath-carlos-vidal';

      const first = await threads.openThread({ participantId });
      const second = await threads.openThread({ participantId });

      expect(first.created).toBe(true);
      expect(second.created).toBe(false);
      expect(second.thread.id).toBe(first.thread.id);

      // Y la bandeja tiene UNA sola conversación con esa persona, no dos.
      const list = await threads.getThreads();
      expect(list.filter((t) => t.id === first.thread.id)).toHaveLength(1);
    });

    it('el hilo recién abierto tiene histórico vacío, no 404', async () => {
      const { thread } = await threads.openThread({ participantId: 'ath-nuria-gil' });
      const page = await messages.getThreadMessages(thread.id);

      expect(page.messages).toEqual([]);
      expect(page.hasMore).toBe(false);
    });

    it('aparece en la bandeja y ésta sigue ordenada por updatedAtUtc descendente', async () => {
      const { thread } = await threads.openThread({ participantId: 'ath-luis-prieto' });

      const list = await threads.getThreads();
      expect(list.some((t) => t.id === thread.id)).toBe(true);

      const dates = list.map((t) => t.updatedAtUtc);
      expect([...dates].sort().reverse()).toEqual(dates);
    });

    it('rechaza una petición sin participante antes de salir a la red', async () => {
      await expect(threads.openThread({ participantId: '' })).rejects.toThrow();
    });
  });

  describe('POST threads — hilo DE GRUPO (ligado al grupo, no a sus miembros)', () => {
    it('devuelve 200 y el hilo EXISTENTE del grupo, sin crear otro muro', async () => {
      // `grp-triatlon-elite` es el id del grupo en el roster; la fixture de mensajería
      // ya tiene su hilo (ver GROUP_ALIAS: las dos fixtures son independientes por B1).
      const { thread, created } = await threads.openThread({ groupId: 'grp-triatlon-elite' });

      expect(created).toBe(false);
      expect(thread.kind).toBe('group');
      expect(thread.groupId).toBe('grp-triatlon');
      expect(() => threads.ThreadSchema.parse(thread)).not.toThrow();
    });

    it('crea (201) el muro del grupo la primera vez, vacío y LIGADO al grupo', async () => {
      const { thread, created } = await threads.openThread({ groupId: 'grp-running-madrid' });

      expect(created).toBe(true);
      expect(thread.kind).toBe('group');
      // Lo que hace que las altas y bajas cambien quién lo recibe: el hilo apunta al
      // grupo en vez de guardar una foto congelada de sus miembros.
      expect(thread.groupId).toBe('grp-running-madrid');
      expect(thread.lastMessage).toBeNull();
      // Un grupo no tiene presencia: ni punto verde ni "responde en ~15 min".
      expect(thread.participant.online).toBe(false);
      expect(thread.participant.presenceLabel).toBeNull();
    });

    it('IDEMPOTENTE POR GRUPO: dos entrenadores caen en el MISMO muro', async () => {
      const groupId = 'grp-natacion-master';

      const first = await threads.openThread({ groupId });
      const second = await threads.openThread({ groupId });

      expect(first.created).toBe(true);
      expect(second.created).toBe(false);
      expect(second.thread.id).toBe(first.thread.id);

      const list = await threads.getThreads();
      expect(list.filter((t) => t.groupId === groupId)).toHaveLength(1);
    });

    it('el muro recién abierto tiene histórico vacío, no 404', async () => {
      const { thread } = await threads.openThread({ groupId: 'grp-fuerza' });
      const page = await messages.getThreadMessages(thread.id);

      expect(page.messages).toEqual([]);
      expect(page.hasMore).toBe(false);
    });

    it('una conversación 1:1 NO lleva groupId', async () => {
      const list = await threads.getThreads();
      for (const thread of list.filter((t) => t.kind === 'dm')) {
        expect(thread.groupId).toBeNull();
      }
    });

    it('rechaza el cuerpo vacío y el que manda las dos formas a la vez', async () => {
      // La unión del contrato para esto antes de salir a la red: `{}` y
      // `{participantId, groupId}` son peticiones sin sentido, no dudas del servidor.
      await expect(threads.openThread({ groupId: '' })).rejects.toThrow();
      await expect(
        threads.openThread({
          participantId: 'ath-ana-serrano',
          groupId: 'grp-fuerza',
        } as never),
      ).rejects.toThrow();
    });
  });

  describe('POST read / typing', () => {
    it('read responde { ok: true }', async () => {
      await expect(messages.postThreadRead(firstThreadId)).resolves.toEqual({ ok: true });
    });

    it('typing no lanza nunca: es una señal de cortesía', async () => {
      await expect(messages.postThreadTyping(firstThreadId)).resolves.toBeUndefined();
      await expect(messages.postThreadTyping('thr-no-existe')).resolves.toBeUndefined();
    });
  });
});
