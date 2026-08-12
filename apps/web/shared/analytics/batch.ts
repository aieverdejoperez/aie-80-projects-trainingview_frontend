// Event queue + flush. In-memory ring of pending events that drains either
// every FLUSH_INTERVAL_MS or on `pagehide` / `visibilitychange` to never lose
// data on unload. Adapter list is mutable to allow runtime registration.

import { debugAdapter } from './adapters/debug';
import type { EventAdapter, EventPayload } from './types';

const FLUSH_INTERVAL_MS = 5_000;
const MAX_QUEUE = 200;

const queue: EventPayload[] = [];
const adapters: EventAdapter[] = [debugAdapter];

let flushTimer: ReturnType<typeof setTimeout> | null = null;
let listenersAttached = false;

function attachUnloadListeners(): void {
  if (listenersAttached || typeof window === 'undefined') return;
  listenersAttached = true;
  const flushNow = () => flush();
  window.addEventListener('pagehide', flushNow);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') flushNow();
  });
}

function scheduleFlush(): void {
  if (flushTimer !== null) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    flush();
  }, FLUSH_INTERVAL_MS);
}

export function enqueue(payload: EventPayload): void {
  attachUnloadListeners();
  queue.push(payload);
  if (queue.length >= MAX_QUEUE) {
    flush();
  } else {
    scheduleFlush();
  }
}

export function flush(): void {
  if (queue.length === 0) return;
  const batch = queue.splice(0, queue.length);
  for (const adapter of adapters) {
    try {
      adapter(batch);
    } catch (err) {
      if (process.env.NODE_ENV !== 'production') {
        console.error('[tv-analytics] adapter error', err);
      }
    }
  }
}

export function registerAdapter(adapter: EventAdapter): void {
  adapters.push(adapter);
}

export function clearAdapters(): void {
  adapters.length = 0;
}
