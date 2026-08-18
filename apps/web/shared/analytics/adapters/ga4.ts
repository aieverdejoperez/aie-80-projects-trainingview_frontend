// GA4 adapter — sends events through `gtag` (loaded via next/script in root layout).
//
// Wiring:
//   <Script src={`https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`} />
//   <Script id="gtag-init">{`
//     window.dataLayer = window.dataLayer || [];
//     function gtag(){dataLayer.push(arguments);}
//     gtag('js', new Date()); gtag('config', '${MEASUREMENT_ID}');
//   `}</Script>
//
//   registerAdapter(ga4Adapter)
//
// GA4 limits event names to a-z + _ and max 40 chars; this adapter rewrites
// `auth.login.submit` -> `auth_login_submit`.

import type { EventAdapter, EventPayload } from '../types';

declare global {
  interface Window {
    gtag?: (command: 'event', name: string, params: Record<string, unknown>) => void;
  }
}

function normalizeName(id: string): string {
  return id.replace(/\./g, '_').slice(0, 40);
}

export const ga4Adapter: EventAdapter = (events: EventPayload[]) => {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  for (const event of events) {
    window.gtag('event', normalizeName(event.id), {
      page_location: event.ctx.route,
      theme: event.ctx.theme,
      locale: event.ctx.locale,
      session_id: event.ctx.sessionId,
      ...event.props,
    });
  }
};
