// i18n diccionario BUSINESS — copy de las views del bounded context business
// (dashboard R029 · clientes R030 · servicios R031 · facturación R032 · reportes R034 ·
// marketing R035).
//
// Fallback honesto: en/ca/fr/de/it/pt = es hasta que llegue la traducción real
// (TV-559 build-sync multi-locale). El i18n:audit los marca como deuda de
// traducción pendiente — es la señal correcta, no se inventan traducciones.

import type { Locale } from '../locales';

export type BusinessDict = {
  dashboard: {
    title: string;
    subtitle: string;
    stat_active_clients: string;
    stat_monthly_revenue: string;
    stat_pending_invoices: string;
    stat_sessions_week: string;
    revenue_trend_title: string;
    /** Comparativa contra el mes anterior y contexto de cada cifra. */
    vs_previous: string;
    trend_hint: string;
    error: string;
    empty: string;
    empty_trend: string;
  };
  clients: {
    title: string;
    subtitle: string;
    col_client: string;
    col_plan: string;
    col_status: string;
    col_since: string;
    status_active: string;
    status_paused: string;
    status_lead: string;
    no_plan: string;
    open: string;
    summary_active: string;
    summary_paused: string;
    summary_leads: string;
    error: string;
    empty: string;
  };
  services: {
    title: string;
    subtitle: string;
    new_service: string;
    billing_one_off: string;
    billing_monthly: string;
    billing_quarterly: string;
    billing_yearly: string;
    status_active: string;
    status_inactive: string;
    actions_label: string;
    edit: string;
    delete: string;
    summary_catalog: string;
    summary_active: string;
    summary_recurring: string;
    error: string;
    empty: string;
  };
  billing: {
    title: string;
    subtitle: string;
    new_invoice: string;
    col_client: string;
    col_status: string;
    col_amount: string;
    col_issued: string;
    col_due: string;
    status_draft: string;
    status_sent: string;
    status_paid: string;
    status_overdue: string;
    filter_all: string;
    summary_collected: string;
    summary_pending: string;
    summary_overdue: string;
    overdue_days: string;
    error: string;
    empty: string;
    empty_filtered: string;
  };
  marketing: {
    referral_code_title: string;
  };
  reports: {
    title: string;
    subtitle: string;
    revenue_by_month_title: string;
    client_growth_title: string;
    top_services_title: string;
    kpi_total: string;
    kpi_months: string;
    kpi_average: string;
    kpi_best_month: string;
    kpi_delta: string;
    kpi_clients: string;
    growth_hint: string;
    of_total: string;
    error: string;
    empty: string;
    empty_series: string;
  };
};

const es: BusinessDict = {
  dashboard: {
    title: 'Dashboard',
    subtitle: 'Resumen ejecutivo de tu negocio: clientes, ingresos y actividad de la semana.',
    stat_active_clients: 'Clientes activos',
    stat_monthly_revenue: 'Ingresos del mes',
    stat_pending_invoices: 'Facturas pendientes',
    stat_sessions_week: 'Sesiones esta semana',
    revenue_trend_title: 'Tendencia de ingresos',
    vs_previous: 'vs. mes anterior',
    trend_hint: 'Últimos meses facturados',
    error: 'No se pudieron cargar los datos del dashboard. Reintenta en unos segundos.',
    empty: 'Aún no hay datos de negocio que mostrar.',
    empty_trend: 'Sin histórico de ingresos todavía.',
  },
  clients: {
    title: 'Clientes',
    subtitle: 'Tu cartera de atletas: estado comercial y plan contratado.',
    col_client: 'Cliente',
    col_plan: 'Plan',
    col_status: 'Estado',
    col_since: 'Desde',
    status_active: 'Activo',
    status_paused: 'En pausa',
    status_lead: 'Lead',
    no_plan: 'Sin plan',
    open: 'Abrir',
    summary_active: 'activos',
    summary_paused: 'en pausa',
    summary_leads: 'leads',
    error: 'No se pudieron cargar los clientes. Reintenta en unos segundos.',
    empty: 'Aún no tienes clientes en tu cartera.',
  },
  services: {
    title: 'Servicios',
    subtitle: 'Catálogo de servicios que ofreces: precio, periodicidad y disponibilidad.',
    new_service: 'Nuevo servicio',
    billing_one_off: 'Pago único',
    billing_monthly: 'Mensual',
    billing_quarterly: 'Trimestral',
    billing_yearly: 'Anual',
    status_active: 'Activo',
    status_inactive: 'Inactivo',
    actions_label: 'Acciones del servicio',
    edit: 'Editar',
    delete: 'Borrar',
    summary_catalog: 'en catálogo',
    summary_active: 'a la venta',
    summary_recurring: 'recurrentes',
    error: 'No se pudieron cargar los servicios. Reintenta en unos segundos.',
    empty: 'Tu catálogo está vacío. Crea el primer servicio.',
  },
  billing: {
    title: 'Facturación',
    subtitle: 'Facturas emitidas a tus clientes: estado, importe y vencimientos.',
    new_invoice: 'Nueva factura',
    col_client: 'Cliente',
    col_status: 'Estado',
    col_amount: 'Importe',
    col_issued: 'Emitida',
    col_due: 'Vence',
    status_draft: 'Borrador',
    status_sent: 'Enviada',
    status_paid: 'Pagada',
    status_overdue: 'Vencida',
    filter_all: 'Todas',
    summary_collected: 'Cobrado',
    summary_pending: 'Pendiente de cobro',
    summary_overdue: 'Vencido',
    overdue_days: 'días de retraso',
    error: 'No se pudieron cargar las facturas. Reintenta en unos segundos.',
    empty: 'Todavía no has emitido ninguna factura.',
    empty_filtered: 'No hay facturas en ese estado.',
  },
  marketing: {
    referral_code_title: 'Código de referido',
  },
  reports: {
    title: 'Reportes',
    subtitle: 'Evolución de tu negocio: ingresos, crecimiento de clientes y servicios top.',
    revenue_by_month_title: 'Ingresos por mes',
    client_growth_title: 'Crecimiento de clientes',
    top_services_title: 'Servicios top por ingresos',
    kpi_total: 'Facturado',
    kpi_months: 'meses',
    kpi_average: 'Media por mes',
    kpi_best_month: 'Mejor mes',
    kpi_delta: 'Último mes',
    kpi_clients: 'clientes',
    growth_hint: 'La columna de la derecha es el alta neta de cada mes.',
    of_total: 'del total',
    error: 'No se pudieron cargar los reportes. Reintenta en unos segundos.',
    empty: 'Aún no hay datos suficientes para generar reportes.',
    empty_series: 'Sin datos en esta serie todavía.',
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
