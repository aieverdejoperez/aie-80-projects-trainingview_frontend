// Cookie consent data — 4 categorías literal Figma C007 (8454:30).

export type CookieKey = 'necessary' | 'functional' | 'analytics' | 'marketing';

export interface ConsentState {
  necessary: true;
  functional: boolean;
  analytics: boolean;
  marketing: boolean;
  decidedAt: string | null;
}

export interface CookieCategory {
  key: CookieKey;
  title: string;
  badge: { label: string; tone: 'mint' | 'grey' };
  description: string;
  defaultOn: boolean;
  locked: boolean;
}

export const COOKIE_CATEGORIES: CookieCategory[] = [
  {
    key: 'necessary',
    title: 'Estrictamente necesarias',
    badge: { label: 'Siempre activas', tone: 'mint' },
    description:
      'Sesión (tv_session), consent (tv_consent), idioma (tv_locale), atribución UTM (tv_attribution).',
    defaultOn: true,
    locked: true,
  },
  {
    key: 'functional',
    title: 'Funcionales',
    badge: { label: 'Recomendadas', tone: 'grey' },
    description: 'Recordar preferencias de UI, tema oscuro/claro, última sesión activa.',
    defaultOn: true,
    locked: false,
  },
  {
    key: 'analytics',
    title: 'Analítica',
    badge: { label: 'Opcional', tone: 'grey' },
    description: 'Plausible Analytics (sin cookies, no requiere consentimiento).',
    defaultOn: true,
    locked: false,
  },
  {
    key: 'marketing',
    title: 'Marketing',
    badge: { label: 'Opcional', tone: 'grey' },
    description: 'Sin cookies de marketing activas. Te avisaremos si se añaden.',
    defaultOn: false,
    locked: false,
  },
];

export const DEFAULT_CONSENT: ConsentState = {
  necessary: true,
  functional: true,
  analytics: true,
  marketing: false,
  decidedAt: null,
};

export const REJECT_ALL_CONSENT: ConsentState = {
  necessary: true,
  functional: false,
  analytics: false,
  marketing: false,
  decidedAt: null,
};
