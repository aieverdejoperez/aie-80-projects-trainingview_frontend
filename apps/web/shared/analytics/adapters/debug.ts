// Debug adapter — prints events to the console in dev. Active by default in
// development; off in production. Replace with PostHog / GA4 / Segment adapter
// when those land (see ANALYTICS.md §Adapters).

import type { EventPayload } from '../types';

export function debugAdapter(events: EventPayload[]): void {
  if (events.length === 0) return;
  if (typeof console === 'undefined' || !console.groupCollapsed) {
    return;
  }
  // Este bucle estaba VACÍO: el adaptador abría el grupo en consola y no escribía ni un
  // evento dentro, así que activar la depuración de analítica no servía para nada.
  for (const e of events) {
    console.info(e.id, e.props ?? {});
  }
}
