// Tests para el queue + flush del pipeline de analytics. Cubrimos:
//   1. Enqueue + flush manual drena los eventos a los adapters registrados.
//   2. El timer de FLUSH_INTERVAL_MS (5s) drena automaticamente.
//   3. El threshold MAX_QUEUE (200) fuerza flush sincrono.
//   4. `pagehide` y `visibilitychange` (hidden) disparan flush.
//   5. flush() es no-op cuando la cola esta vacia.
//   6. Errores en un adapter no interrumpen a los demas.
//   7. registerAdapter / clearAdapters mutan la lista en runtime.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { noop } from '@/tests/shared/noop';
import { clearAdapters, enqueue, flush, registerAdapter } from './batch';
import type { EventAdapter, EventPayload } from './types';

function makePayload(id = 'test.event'): EventPayload {
  return {
    // El test no valida el registry, solo el transporte: casteo a EventId.
    id: id as EventPayload['id'],
    ctx: {
      ts: Date.now(),
      route: '/',
      theme: null,
      viewport: null,
      locale: null,
      sessionId: 'sess-test',
      deviceId: 'dev-test',
    },
    props: {},
  };
}

describe('batch queue + flush', () => {
  beforeEach(() => {
    // Cada test arranca con timers fake para neutralizar cualquier timer
    // residual del modulo (flushTimer es estado a nivel de modulo). Tests que
    // no necesitan tiempo simulado pueden ignorarlo: vi.runAllTimers en el
    // afterEach drena lo pendiente.
    vi.useFakeTimers();
    // Drenamos la cola y los timers para neutralizar residuos de tests previos.
    clearAdapters();
    flush();
    vi.runAllTimers();
    clearAdapters();
  });

  afterEach(() => {
    // Liberamos cualquier timer pendiente para evitar fugas entre tests.
    vi.runAllTimers();
    vi.useRealTimers();
  });

  describe('enqueue + flush manual', () => {
    it('encola un evento y lo entrega al adapter al hacer flush', () => {
      const received: EventPayload[][] = [];
      registerAdapter((batch) => received.push(batch));

      enqueue(makePayload('a'));
      enqueue(makePayload('b'));

      flush();

      expect(received).toHaveLength(1);
      expect(received[0]).toHaveLength(2);
      expect(received[0]?.[0]?.id).toBe('a');
      expect(received[0]?.[1]?.id).toBe('b');
    });

    it('flush() no llama al adapter cuando la cola esta vacia', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      flush();

      expect(adapter).not.toHaveBeenCalled();
    });

    it('vacia la cola tras flush — un segundo flush no reentrega los mismos eventos', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      enqueue(makePayload('one'));
      flush();
      flush();

      expect(adapter).toHaveBeenCalledTimes(1);
    });
  });

  describe('flush por intervalo (timer)', () => {
    it('drena automaticamente tras FLUSH_INTERVAL_MS (5000ms)', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      enqueue(makePayload('timed'));
      expect(adapter).not.toHaveBeenCalled();

      vi.advanceTimersByTime(4_999);
      expect(adapter).not.toHaveBeenCalled();

      vi.advanceTimersByTime(1);
      expect(adapter).toHaveBeenCalledOnce();
      expect(adapter).toHaveBeenCalledWith([expect.objectContaining({ id: 'timed' })]);
    });

    it('no programa un segundo timer mientras hay uno pendiente', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      enqueue(makePayload('a'));
      enqueue(makePayload('b'));
      enqueue(makePayload('c'));

      vi.advanceTimersByTime(5_000);

      // Las tres llegan en un unico batch porque comparten el mismo timer.
      expect(adapter).toHaveBeenCalledTimes(1);
      expect(adapter.mock.calls[0]?.[0]).toHaveLength(3);
    });
  });

  describe('flush forzado por MAX_QUEUE', () => {
    it('flushea sincronamente al alcanzar 200 eventos sin esperar el timer', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      for (let i = 0; i < 200; i++) {
        enqueue(makePayload(`evt-${i}`));
      }

      // No avanzamos el timer; el flush debe haberse disparado al llegar al cap.
      expect(adapter).toHaveBeenCalledOnce();
      expect(adapter.mock.calls[0]?.[0]).toHaveLength(200);
    });
  });

  describe('flush en unload (pagehide / visibilitychange)', () => {
    it('flushea al disparar el evento pagehide', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      enqueue(makePayload('beforeunload'));
      expect(adapter).not.toHaveBeenCalled();

      window.dispatchEvent(new Event('pagehide'));

      expect(adapter).toHaveBeenCalledOnce();
      expect(adapter.mock.calls[0]?.[0]).toHaveLength(1);
    });

    it('flushea cuando document.visibilityState pasa a "hidden"', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      enqueue(makePayload('hidden'));

      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'hidden',
      });
      document.dispatchEvent(new Event('visibilitychange'));

      expect(adapter).toHaveBeenCalledOnce();
    });

    it('no flushea cuando visibilityState pasa a un valor distinto de "hidden"', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      enqueue(makePayload('still-visible'));

      Object.defineProperty(document, 'visibilityState', {
        configurable: true,
        get: () => 'visible',
      });
      document.dispatchEvent(new Event('visibilitychange'));

      expect(adapter).not.toHaveBeenCalled();
    });
  });

  describe('robustez frente a errores en adapters', () => {
    it('un adapter que lanza no impide que los demas reciban el batch', () => {
      const survivor = vi.fn();
      const failing: EventAdapter = () => {
        throw new Error('boom');
      };
      // Silenciamos el console.error del path no-production para no contaminar el output.
      const errSpy = vi.spyOn(console, 'error').mockImplementation(noop);

      registerAdapter(failing);
      registerAdapter(survivor);

      enqueue(makePayload('resilient'));
      flush();

      expect(survivor).toHaveBeenCalledOnce();
      errSpy.mockRestore();
    });
  });

  describe('registerAdapter / clearAdapters', () => {
    it('clearAdapters elimina todos los adapters registrados', () => {
      const adapter = vi.fn();
      registerAdapter(adapter);

      clearAdapters();

      enqueue(makePayload('nobody-listening'));
      flush();

      expect(adapter).not.toHaveBeenCalled();
    });

    it('registerAdapter agrega adapters acumulativamente y todos reciben el batch', () => {
      const a = vi.fn();
      const b = vi.fn();
      registerAdapter(a);
      registerAdapter(b);

      enqueue(makePayload('fanout'));
      flush();

      expect(a).toHaveBeenCalledOnce();
      expect(b).toHaveBeenCalledOnce();
    });
  });
});
