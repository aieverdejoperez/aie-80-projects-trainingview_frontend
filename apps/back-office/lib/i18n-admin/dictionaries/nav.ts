import type { Locale } from '../locales';

// Diccionario de la navegación lateral del back-office (CMP-R025-NAV-Sidebar).
// Las claves coinciden con los `id` de cada leaf y con un `sectionId` estable de
// nav-config.ts → así las labels del menú salen de aquí vía useDict, no
// hardcodeadas en el config ni en el componente. Añadir un idioma = rellenar su
// clave con el mismo shape.

export interface NavDict {
  sections: {
    platform: string;
    security: string;
    product: string;
    business: string;
  };
  items: {
    dashboard: string;
    users: string;
    moderation: string;
    disputes: string;
    audit: string;
    security: string;
    'feature-flags': string;
    dictionaries: string;
    'sports-catalog': string;
    siku: string;
    themes: string;
    i18n: string;
    emailCommunication: string;
    notifications: string;
    billing: string;
    coupons: string;
    kyc: string;
    kb: string;
    tickets: string;
    events: string;
    'tokens-mkt': string;
  };
}

export const navDict: Record<Locale, NavDict> = {
  es: {
    sections: {
      platform: 'PLATAFORMA',
      security: 'SEGURIDAD & AUDITORÍA',
      product: 'PRODUCTO',
      business: 'NEGOCIO',
    },
    items: {
      dashboard: 'Panel de control',
      users: 'Usuarios',
      moderation: 'Moderación',
      disputes: 'Disputas',
      audit: 'Registro de auditoría',
      security: 'Panel de seguridad',
      'feature-flags': 'Banderas de función',
      dictionaries: 'Diccionarios',
      'sports-catalog': 'Catálogo de actividades',
      siku: 'SIKU AI',
      themes: 'Temas y apariencia',
      i18n: 'i18n',
      emailCommunication: 'Comunicación por email',
      notifications: 'Comunicación por email',
      billing: 'Facturación',
      coupons: 'Licencias',
      kyc: 'KYC / KYB',
      kb: 'Base de conocimiento',
      tickets: 'Tickets',
      events: 'Eventos',
      'tokens-mkt': 'Tokens y mercado',
    },
  },
};
