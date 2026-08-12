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
    email: 'soporte@trainingview.com',
    helper: 'Respuesta <24h laborables',
    href: 'mailto:soporte@trainingview.com',
  },
  {
    icon: 'commercial',
    title: 'Comercial / Demos',
    email: 'ventas@trainingview.com',
    helper: 'Demos personalizadas para clubs y federaciones',
    href: 'mailto:ventas@trainingview.com',
  },
  {
    icon: 'press',
    title: 'Prensa',
    email: 'prensa@trainingview.com',
    helper: 'Press kit y entrevistas con CEO',
    href: 'mailto:prensa@trainingview.com',
  },
  {
    icon: 'privacy',
    title: 'Privacidad / DPO',
    email: 'dpo@trainingview.com',
    helper: 'RGPD, derechos ARCO',
    href: 'mailto:dpo@trainingview.com',
  },
  {
    icon: 'security',
    title: 'Seguridad',
    email: 'security@trainingview.com',
    helper: 'RFC 9116 · responsible disclosure',
    href: 'mailto:security@trainingview.com',
  },
];
