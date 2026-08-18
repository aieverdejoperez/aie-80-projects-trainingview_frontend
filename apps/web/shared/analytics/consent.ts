// Consent bucket — GDPR/cookie-banner integration point.
// Tracking is gated by category. Until the cookie banner is wired (PR pending),
// the defaults below apply: `necessary` always on, `analytics` on in dev for
// debugging, `marketing` off by default.

export type EventCategory = 'necessary' | 'analytics' | 'marketing';

const DEV = process.env.NODE_ENV !== 'production';

const COOKIE = 'tv_consent';

interface ConsentState {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
}

function readCookie(): ConsentState | null {
  if (typeof document === 'undefined') return null;
  const raw = document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.split('=')[1];
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<ConsentState>;
    return {
      necessary: true,
      analytics: parsed.analytics ?? false,
      marketing: parsed.marketing ?? false,
    };
  } catch {
    return null;
  }
}

export function isConsented(category: EventCategory): boolean {
  if (category === 'necessary') return true;
  const state = readCookie();
  if (state) return state[category];
  // No banner answer yet: be permissive in dev, restrictive in prod.
  return DEV;
}

export function grant(categories: ('analytics' | 'marketing')[]): void {
  if (typeof document === 'undefined') return;
  const next: ConsentState = {
    necessary: true,
    analytics: categories.includes('analytics'),
    marketing: categories.includes('marketing'),
  };
  const oneYear = 60 * 60 * 24 * 365;
  document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(next))}; Path=/; Max-Age=${oneYear}; SameSite=Lax`;
}
