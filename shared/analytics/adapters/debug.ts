// Debug adapter — prints events to the console in dev. Active by default in
// development; off in production. Replace with PostHog / GA4 / Segment adapter
// when those land (see ANALYTICS.md §Adapters).

import type { EventPayload } from '../types';

export function debugAdapter(events: EventPayload[]): void {
  if (events.length === 0) return;
  if (typeof console === 'undefined' || !console.groupCollapsed) {
    // biome-ignore lint/suspicious/noConsole: adapter debug — output console intencional
    console.log('[tv-analytics]', events);
    return;
  }
  // biome-ignore lint/suspicious/noConsole: adapter debug — output console intencional
  console.groupCollapsed(`[tv-analytics] ${events.length} event(s)`);
  for (const e of events) {
    // biome-ignore lint/suspicious/noConsole: adapter debug — output console intencional
    console.log(e.id, { ctx: e.ctx, props: e.props });
  }
  // biome-ignore lint/suspicious/noConsole: adapter debug — output console intencional
  console.groupEnd();
}
