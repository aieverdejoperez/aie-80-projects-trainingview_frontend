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
    /** Bloque héroe: ingreso recurrente. */
    mrr_title: string;
    mrr_hint: string;
    mrr_subs: string;
    /** Comparativa contra el mes anterior y contexto de cada cifra. */
    vs_previous: string;
    /** Serie mensual de facturación. */
    trend_title: string;
    trend_hint: string;
    trend_average: string;
    trend_down: string;
    /** Movimiento de cartera del mes. */
    flow_new: string;
    flow_churned: string;
    flow_net: string;
    flow_trials: string;
    stat_active_clients: string;
    stat_monthly_revenue: string;
    stat_pending: string;
    stat_pending_invoices: string;
    stat_sessions_week: string;
    /** Cobros vencidos (lista accionable). */
    overdue_title: string;
    overdue_total: string;
    overdue_days: string;
    overdue_reminded: string;
    overdue_remind: string;
    overdue_remind_sent: string;
    overdue_remind_error: string;
    overdue_empty: string;
    overdue_all: string;
    /** Próximas renovaciones. */
    renewals_title: string;
    renewals_hint: string;
    renewals_auto: string;
    renewals_manual: string;
    renewals_at_risk: string;
    renewals_empty: string;
    /** Registro de actividad. */
    activity_title: string;
    activity_hint: string;
    activity_all: string;
    activity_empty: string;
    act_signup: string;
    act_payment: string;
    act_churn: string;
    act_plan_change: string;
    act_invoice_sent: string;
    act_trial_started: string;
    /** Abreviaturas de tiempo (se componen con la cifra: «5 d», «hace 3 h»). */
    ago: string;
    hours_abbr: string;
    days_abbr: string;
    minutes_abbr: string;
    go_clients: string;
    error: string;
    empty: string;
    empty_trend: string;
  };
  clients: {
    title: string;
    subtitle: string;
    new_client: string;
    search_placeholder: string;
    search_label: string;
    /** Embudo del ciclo de vida (rótulos en plural, son recuentos). */
    funnel_title: string;
    funnel_all: string;
    stage_lead: string;
    stage_trial: string;
    stage_active: string;
    stage_paused: string;
    stage_churned: string;
    /** Estado de una fila (singular). */
    status_lead: string;
    status_trial: string;
    status_active: string;
    status_paused: string;
    status_churned: string;
    /** Cifras de cabecera. */
    summary_mrr: string;
    summary_ltv: string;
    summary_at_risk: string;
    summary_upsell: string;
    col_client: string;
    col_status: string;
    col_plan: string;
    col_seniority: string;
    col_ltv: string;
    col_renews: string;
    col_risk: string;
    col_activity: string;
    risk_low: string;
    risk_medium: string;
    risk_high: string;
    cycle_monthly: string;
    cycle_quarterly: string;
    cycle_yearly: string;
    cycle_one_off: string;
    no_plan: string;
    upsell_label: string;
    sort_label: string;
    sort_risk: string;
    sort_ltv: string;
    sort_renewal: string;
    sort_name: string;
    sessions_abbr: string;
    years_abbr: string;
    months_abbr: string;
    days_abbr: string;
    open: string;
    error: string;
    empty: string;
    empty_filtered: string;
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
    col_reference: string;
    col_client: string;
    col_status: string;
    col_amount: string;
    col_issued: string;
    col_due: string;
    status_draft: string;
    status_sent: string;
    status_paid: string;
    status_overdue: string;
    status_rectified: string;
    kind_rectification: string;
    filter_all: string;
    summary_collected: string;
    summary_pending: string;
    summary_overdue: string;
    overdue_days: string;
    error: string;
    empty: string;
    empty_filtered: string;
    /** Panel de detalle: la factura tal y como se imprime. */
    open: string;
    close: string;
    detail_error: string;
    detail_hint: string;
    party_issuer: string;
    party_customer: string;
    tax_id: string;
    issued_on: string;
    due_on: string;
    sent_on: string;
    paid_on: string;
    line_concept: string;
    line_qty: string;
    line_unit: string;
    line_vat: string;
    line_subtotal: string;
    totals_subtotal: string;
    totals_vat: string;
    totals_withholding: string;
    totals_total: string;
    payment_method: string;
    method_transfer: string;
    method_card: string;
    method_direct_debit: string;
    method_cash: string;
    method_other: string;
    notes_title: string;
    rectifies_note: string;
    rectified_by_note: string;
    /** Acciones sobre la factura. */
    action_download: string;
    action_send: string;
    action_mark_paid: string;
    action_rectify: string;
    action_error: string;
    no_delete_note: string;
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
    // «Dashboard» estaba en inglés en una app en español, y además no es lo que dice la
    // pestaña de navegación («Resumen»). Un rótulo, un nombre.
    title: 'Resumen',
    subtitle: 'Cómo va tu negocio y qué tienes que hacer hoy.',
    mrr_title: 'Ingreso recurrente',
    mrr_hint: 'Lo que entra cada mes por suscripciones vivas, sin pagos únicos.',
    mrr_subs: 'suscripciones',
    vs_previous: 'vs. mes anterior',
    trend_title: 'Facturación por mes',
    trend_hint: 'Últimos 12 meses',
    trend_average: 'Media',
    trend_down: 'Mes a la baja',
    flow_new: 'Altas del mes',
    flow_churned: 'Bajas del mes',
    flow_net: 'Neto',
    flow_trials: 'Pruebas abiertas',
    stat_active_clients: 'Clientes activos',
    stat_monthly_revenue: 'Facturado este mes',
    stat_pending: 'Pendiente de cobro',
    stat_pending_invoices: 'facturas',
    stat_sessions_week: 'Sesiones esta semana',
    overdue_title: 'Cobros vencidos',
    overdue_total: 'sin cobrar',
    overdue_days: 'días de retraso',
    overdue_reminded: 'Ya reclamado',
    overdue_remind: 'Reclamar',
    overdue_remind_sent: 'Reclamación enviada',
    overdue_remind_error: 'No se pudo enviar la reclamación. Reintenta en unos segundos.',
    overdue_empty: 'Ni un euro vencido. Todo cobrado.',
    overdue_all: 'Ir a facturación',
    renewals_title: 'Próximas renovaciones',
    renewals_hint: 'Ordenadas por fecha',
    renewals_auto: 'Automática',
    renewals_manual: 'Confirmar a mano',
    renewals_at_risk: 'En riesgo',
    renewals_empty: 'No hay renovaciones a la vista.',
    activity_title: 'Actividad reciente',
    activity_hint: 'Lo último que ha movido tu negocio',
    activity_all: 'Ver reportes',
    activity_empty: 'Todavía no hay actividad registrada.',
    act_signup: 'Alta',
    act_payment: 'Cobro',
    act_churn: 'Baja',
    act_plan_change: 'Cambio de plan',
    act_invoice_sent: 'Factura emitida',
    act_trial_started: 'Prueba iniciada',
    ago: 'hace',
    hours_abbr: 'h',
    days_abbr: 'd',
    minutes_abbr: 'min',
    go_clients: 'Ver cartera',
    error: 'No se pudo cargar el resumen del negocio. Reintenta en unos segundos.',
    empty: 'Aún no hay datos de negocio que mostrar.',
    empty_trend: 'Sin histórico de facturación todavía.',
  },
  clients: {
    title: 'Clientes',
    subtitle: 'Tu cartera de principio a fin: quién entra, cuánto vale y a quién vas a perder.',
    new_client: 'Nuevo cliente',
    search_placeholder: 'Buscar por nombre, email o plan',
    search_label: 'Buscar en la cartera',
    funnel_title: 'Ciclo de vida',
    funnel_all: 'Toda la cartera',
    stage_lead: 'Leads',
    stage_trial: 'En prueba',
    stage_active: 'Activos',
    stage_paused: 'En pausa',
    stage_churned: 'Bajas',
    status_lead: 'Lead',
    status_trial: 'Prueba',
    status_active: 'Activo',
    status_paused: 'En pausa',
    status_churned: 'Baja',
    summary_mrr: 'Ingreso recurrente',
    summary_ltv: 'Valor acumulado',
    summary_at_risk: 'En riesgo de fuga',
    summary_upsell: 'Pueden subir de plan',
    col_client: 'Cliente',
    col_status: 'Estado',
    col_plan: 'Plan',
    col_seniority: 'Antigüedad',
    col_ltv: 'Valor total',
    col_renews: 'Renueva',
    col_risk: 'Riesgo',
    col_activity: 'Sesiones 30 d',
    risk_low: 'Bajo',
    risk_medium: 'Medio',
    risk_high: 'Alto',
    cycle_monthly: 'al mes',
    cycle_quarterly: 'al trimestre',
    cycle_yearly: 'al año',
    cycle_one_off: 'pago único',
    no_plan: 'Sin plan',
    upsell_label: 'Puede subir de plan',
    sort_label: 'Ordenar por',
    sort_risk: 'Riesgo',
    sort_ltv: 'Valor',
    sort_renewal: 'Renovación',
    sort_name: 'Nombre',
    sessions_abbr: 'ses.',
    years_abbr: 'a',
    months_abbr: 'm',
    days_abbr: 'd',
    open: 'Abrir',
    error: 'No se pudieron cargar los clientes. Reintenta en unos segundos.',
    empty: 'Aún no tienes clientes en tu cartera.',
    empty_filtered: 'Ningún cliente encaja con lo que buscas.',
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
    col_reference: 'Número',
    col_client: 'Cliente',
    col_status: 'Estado',
    col_amount: 'Importe',
    col_issued: 'Emitida',
    col_due: 'Vence',
    status_draft: 'Borrador',
    status_sent: 'Enviada',
    status_paid: 'Pagada',
    status_overdue: 'Vencida',
    status_rectified: 'Rectificada',
    kind_rectification: 'Rectificativa',
    filter_all: 'Todas',
    summary_collected: 'Cobrado',
    summary_pending: 'Pendiente de cobro',
    summary_overdue: 'Vencido',
    overdue_days: 'días de retraso',
    error: 'No se pudieron cargar las facturas. Reintenta en unos segundos.',
    empty: 'Todavía no has emitido ninguna factura.',
    empty_filtered: 'No hay facturas en ese estado.',
    open: 'Ver factura',
    close: 'Cerrar',
    detail_error: 'No se pudo cargar la factura. Reintenta en unos segundos.',
    detail_hint: 'Documento tal y como lo recibe el cliente',
    party_issuer: 'Emisor',
    party_customer: 'Cliente',
    tax_id: 'NIF',
    issued_on: 'Emitida',
    due_on: 'Vence',
    sent_on: 'Enviada',
    paid_on: 'Cobrada',
    line_concept: 'Concepto',
    line_qty: 'Cant.',
    line_unit: 'Precio',
    line_vat: 'IVA',
    line_subtotal: 'Base',
    totals_subtotal: 'Base imponible',
    totals_vat: 'IVA',
    totals_withholding: 'Retención IRPF',
    totals_total: 'Total',
    payment_method: 'Forma de cobro',
    method_transfer: 'Transferencia',
    method_card: 'Tarjeta',
    method_direct_debit: 'Domiciliación',
    method_cash: 'Efectivo',
    method_other: 'Otra',
    notes_title: 'Observaciones',
    rectifies_note: 'Rectifica a la factura',
    rectified_by_note: 'Rectificada por',
    action_download: 'Descargar PDF',
    action_send: 'Enviar al cliente',
    action_mark_paid: 'Marcar cobrada',
    action_rectify: 'Emitir rectificativa',
    action_error: 'No se pudo completar la acción. Reintenta en unos segundos.',
    no_delete_note:
      'Una factura emitida no se borra ni se edita: se corrige emitiendo una rectificativa.',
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
