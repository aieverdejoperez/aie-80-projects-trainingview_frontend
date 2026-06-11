// i18n diccionario BUSINESS — copy de las views del bounded context business
// (dashboard R029 · marketing R035 · reports R034). Solo cubre las cadenas que el
// gate view-authoring marca como hardcoded; el resto de copy migrará cuando el
// diseño (Laurent) refine cada pantalla contra su contrato.
//
// Fallback honesto: en/ca/fr/de/it/pt = es hasta que llegue la traducción real
// (TV-559 build-sync multi-locale). El i18n:audit los marca como deuda de
// traducción pendiente — es la señal correcta, no se inventan traducciones.

import type { Locale } from '../locales';

export type BusinessDict = {
  dashboard: {
    stat_active_clients: string;
    stat_monthly_revenue: string;
    stat_pending_invoices: string;
    stat_sessions_week: string;
    revenue_trend_title: string;
  };
  marketing: {
    referral_code_title: string;
  };
  reports: {
    revenue_by_month_title: string;
    client_growth_title: string;
    top_services_title: string;
  };
};

const es: BusinessDict = {
  dashboard: {
    stat_active_clients: 'Clientes activos',
    stat_monthly_revenue: 'Ingresos del mes',
    stat_pending_invoices: 'Facturas pendientes',
    stat_sessions_week: 'Sesiones esta semana',
    revenue_trend_title: 'Tendencia de ingresos',
  },
  marketing: {
    referral_code_title: 'Código de referido',
  },
  reports: {
    revenue_by_month_title: 'Ingresos por mes',
    client_growth_title: 'Crecimiento de clientes',
    top_services_title: 'Servicios top por ingresos',
  },
};

// Fallback honesto a `es` (deuda de traducción, ver cabecera + i18n:audit).
export const BUSINESS_DICTIONARIES: Record<Locale, BusinessDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
