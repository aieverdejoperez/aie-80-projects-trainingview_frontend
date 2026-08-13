// Event context — automatic metadata attached to every emission.
// Resolved lazily on each call so route / theme / viewport stay current.

export interface EventContext {
  ts: number;
  route: string;
  theme: string | null;
  viewport: { w: number; h: number } | null;
  locale: string | null;
  /** Stable per-tab session id (sessionStorage). */
  sessionId: string;
  /** Anonymous device id (localStorage). Empty string when not yet generated. */
  deviceId: string;
}

const SESSION_KEY = 'tv_session_id';
const DEVICE_KEY = 'tv_device_id';

function ensureId(storage: Storage, key: string): string {
  let id = storage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    storage.setItem(key, id);
  }
  return id;
}

export function getContext(): EventContext {
  if (typeof window === 'undefined') {
    return {
      ts: Date.now(),
      route: '',
      theme: null,
      viewport: null,
      locale: null,
      sessionId: '',
      deviceId: '',
    };
  }

  return {
    ts: Date.now(),
    route: window.location.pathname + window.location.search,
    theme: document.documentElement.dataset.theme ?? null,
    viewport: { w: window.innerWidth, h: window.innerHeight },
    locale: document.documentElement.lang || null,
    sessionId: ensureId(window.sessionStorage, SESSION_KEY),
    deviceId: ensureId(window.localStorage, DEVICE_KEY),
  };
}
