import { describe, expect, it, vi } from 'vitest';

import { type EventAdapter, type EventPayload, flush, registerAdapter, track } from './index';

describe('track + flush pipeline', () => {
  it('queues events and drains them through every registered adapter', () => {
    const received: EventPayload[][] = [];
    const adapter: EventAdapter = (batch) => {
      received.push(batch);
    };
    registerAdapter(adapter);

    track('auth.login.submit', { method: 'password' });
    track('auth.login.success', { next: 'home' });

    flush();

    expect(received.length).toBe(1);
    const batch = received[0]!;
    expect(batch).toHaveLength(2);
    expect(batch[0]!.id).toBe('auth.login.submit');
    expect(batch[0]!.props).toEqual({ method: 'password' });
    expect(batch[1]!.id).toBe('auth.login.success');
  });

  it('survives adapter exceptions without losing other adapters', () => {
    const survivor = vi.fn();
    registerAdapter(() => {
      throw new Error('boom');
    });
    registerAdapter(survivor);

    track('auth.logout');
    flush();

    expect(survivor).toHaveBeenCalledOnce();
  });
});
