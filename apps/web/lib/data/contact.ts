// Contact data — 7 reasons + 5 channel cards literal Figma C005 (8454:22).

import type { ContactChannelGlyphName } from '@/components/marketing/contact-channel-glyph';

export type ContactReason =
  | 'sales'
  | 'demo'
  | 'partners'
  | 'press'
  | 'support'
  | 'privacy'
  | 'security';

export const CONTACT_REASONS: ReadonlyArray<{
  id: ContactReason;
  label: string;
}> = [
  { id: 'sales', label: 'Comercial / Ventas' },
  { id: 'demo', label: 'Solicitar demo' },
  { id: 'partners', label: 'Partners' },
  { id: 'press', label: 'Prensa' },
  { id: 'support', label: 'Soporte técnico' },
  { id: 'privacy', label: 'Privacidad / DPO' },
  { id: 'security', label: 'Seguridad' },
];

export interface ContactChannel {
  icon: ContactChannelGlyphName;
  title: string;
  email: string;
  helper: string;
  href: string;
}

export const CONTACT_CHANNELS: ContactChannel[] = [
  {
    icon: 'mail',
    title: 'Soporte general',
    email: 'soporte@trainingview.es',
    helper: 'Respuesta <24h laborables',
    href: 'mailto:soporte@trainingview.es',
  },
  {
    icon: 'commercial',
    title: 'Comercial / Demos',
    email: 'ventas@trainingview.es',
    helper: 'Demos personalizadas para clubs y federaciones',
    href: 'mailto:ventas@trainingview.es',
  },
  {
    icon: 'press',
    title: 'Prensa',
    email: 'prensa@trainingview.es',
    helper: 'Press kit y entrevistas con CEO',
    href: 'mailto:prensa@trainingview.es',
  },
  {
    icon: 'privacy',
    title: 'Privacidad / DPO',
    email: 'dpo@trainingview.es',
    helper: 'RGPD, derechos ARCO',
    href: 'mailto:dpo@trainingview.es',
  },
  {
    icon: 'security',
    title: 'Seguridad',
    email: 'security@trainingview.es',
    helper: 'RFC 9116 · responsible disclosure',
    href: 'mailto:security@trainingview.es',
  },
];
