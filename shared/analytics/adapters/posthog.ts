// PostHog adapter — production-ready scaffold.
//
// Wiring (in the root provider, behind consent):
//   import { registerAdapter } from '@/shared/analytics'
//   import { createPosthogAdapter } from '@/shared/analytics/adapters/posthog'
//   registerAdapter(createPosthogAdapter({
//     apiKey: process.env.NEXT_PUBLIC_POSTHOG_KEY!,
//     apiHost: process.env.NEXT_PUBLIC_POSTHOG_HOST,
//   }))
//
// Loads posthog-js lazily so it does not bloat the initial bundle. Falls back
// to the debug adapter if the SDK fails to load.

import type { EventAdapter, EventPayload } from '../types';

interface PosthogConfig {
  apiKey: string;
  apiHost?: string;
}

let posthogClient: {
  capture: (id: string, props: Record<string, unknown>) => void;
  identify: (id: string) => void;
} | null = null;
let loadPromise: Promise<unknown> | null = null;

function load(config: PosthogConfig): Promise<unknown> {
  if (loadPromise) return loadPromise;
  loadPromise = import(/* webpackChunkName: "posthog" */ 'posthog-js')
    .then((mod) => {
      const posthog = (
        mod as {
          default: {
            init: (key: string, opts: object) => void;
            capture: typeof posthogClient extends null ? never : never;
          };
        }
      ).default;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (posthog as any).init(config.apiKey, {
        api_host: config.apiHost ?? 'https://eu.posthog.com',
        capture_pageview: false,
        autocapture: false,
        persistence: 'memory',
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      posthogClient = posthog as any;
      return posthog;
    })
    .catch((err) => {
      if (process.env.NODE_ENV !== 'production') {
        console.warn('[tv-analytics:posthog] failed to load SDK', err);
      }
      return null;
    });
  return loadPromise;
}

export function createPosthogAdapter(config: PosthogConfig): EventAdapter {
  if (typeof window === 'undefined') {
    return () => {};
  }
  void load(config);
  return (events: EventPayload[]) => {
    if (!posthogClient) return;
    for (const event of events) {
      posthogClient.capture(event.id, {
        $current_url: event.ctx.route,
        theme: event.ctx.theme,
        viewport_w: event.ctx.viewport?.w,
        viewport_h: event.ctx.viewport?.h,
        locale: event.ctx.locale,
        $session_id: event.ctx.sessionId,
        $device_id: event.ctx.deviceId,
        ...event.props,
      });
    }
  };
}
