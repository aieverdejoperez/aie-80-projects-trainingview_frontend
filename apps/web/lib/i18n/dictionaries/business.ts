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
    /** Bloque héroe: LA CAJA DEL MES (previsto / cobrado / programado / vencido). */
    cash_title: string;
    cash_hint: string;
    cash_collected: string;
    cash_scheduled: string;
    cash_overdue: string;
    meter_label: string;
    meter_collected: string;
    meter_hint: string;
    /** Ingreso recurrente. */
    mrr_title: string;
    mrr_subs: string;
    /** Comparativa contra el mes anterior y contexto de cada cifra. */
    vs_previous: string;
    /** Cómo se cobra: desglose del recurrente por forma de pago. */
    methods_title: string;
    methods_automatic: string;
    methods_manual: string;
    methods_empty: string;
    method_direct_debit: string;
    method_card: string;
    method_transfer: string;
    method_cash: string;
    /** Serie mensual de facturación. */
    trend_title: string;
    trend_hint: string;
    trend_average: string;
    trend_forecast: string;
    trend_col_month: string;
    trend_col_amount: string;
    /** Movimiento de cartera del mes. */
    flow_new: string;
    flow_churned: string;
    flow_net: string;
    flow_trials: string;
    stat_active_clients: string;
    stat_sessions_week: string;
    /** Próximos cobros: a quién, cuánto, cuándo y por qué método. */
    upcoming_title: string;
    upcoming_total: string;
    upcoming_more: string;
    upcoming_empty: string;
    upcoming_automatic: string;
    upcoming_manual: string;
    upcoming_will_fail: string;
    upcoming_past_due: string;
    due_today: string;
    due_tomorrow: string;
    due_in: string;
    /** Cobros vencidos (lista accionable). */
    overdue_title: string;
    overdue_total: string;
    overdue_days: string;
    overdue_reminded: string;
    overdue_remind: string;
    overdue_remind_sent: string;
    overdue_remind_error: string;
    overdue_empty: string;
    /** Medios de pago rotos: se arreglan, no se reclaman. */
    issues_title: string;
    issues_hint: string;
    issues_empty: string;
    issue_returned_debit: string;
    issue_card_expired: string;
    issue_card_expiring: string;
    issue_missing_method: string;
    issue_since: string;
    issue_until: string;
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
    go_billing: string;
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
    recurrence_one_off: string;
    recurrence_monthly: string;
    recurrence_quarterly: string;
    recurrence_yearly: string;
    form_client: string;
    form_no_clients: string;
    form_service: string;
    form_service_hint: string;
    form_service_none: string;
    form_concept: string;
    form_concept_placeholder: string;
    form_quantity: string;
    form_unit_price: string;
    form_vat: string;
    form_withholding: string;
    form_recurrence: string;
    form_recurrence_hint: string;
    form_due: string;
    form_due_now: string;
    form_due_days: string;
    form_notes: string;
    form_error: string;
    form_issue_hint: string;
    form_save_draft: string;
    form_issue: string;
    form_submitting: string;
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
    cash_title: 'Caja de',
    cash_hint: 'Todo lo que se cobra este mes: lo que ya entró y lo que queda por entrar.',
    cash_collected: 'Cobrado',
    cash_scheduled: 'Por cobrar',
    cash_overdue: 'Vencido',
    meter_label: 'Parte de la previsión del mes que ya se ha cobrado',
    meter_collected: 'cobrado',
    meter_hint: 'El resto son cargos que aún no han llegado a su fecha.',
    mrr_title: 'Ingreso recurrente',
    mrr_subs: 'suscripciones vivas',
    vs_previous: 'vs. mes anterior',
    methods_title: 'Cómo cobras',
    methods_automatic: 'entran solos',
    methods_manual: 'hay que ir a por ellos cada ciclo.',
    methods_empty: 'Todavía no hay suscripciones activas.',
    method_direct_debit: 'Domiciliación',
    method_card: 'Tarjeta',
    method_transfer: 'Transferencia',
    method_cash: 'Efectivo',
    trend_title: 'Facturación por mes',
    trend_hint: 'Últimos 12 meses',
    trend_average: 'Media',
    trend_forecast: 'Previsión del mes en curso',
    trend_col_month: 'Mes',
    trend_col_amount: 'Facturación',
    flow_new: 'Altas del mes',
    flow_churned: 'Bajas del mes',
    flow_net: 'Neto',
    flow_trials: 'Pruebas abiertas',
    stat_active_clients: 'Clientes activos',
    stat_sessions_week: 'Sesiones esta semana',
    upcoming_title: 'Próximos cobros',
    upcoming_total: 'en 30 días',
    upcoming_more: 'Ver en la cartera los otros',
    upcoming_empty: 'No hay ningún cargo a la vista este mes.',
    upcoming_automatic: 'Automático',
    upcoming_manual: 'A mano',
    upcoming_will_fail: 'Va a fallar',
    upcoming_past_due: 'Ya te debe',
    due_today: 'hoy',
    due_tomorrow: 'mañana',
    due_in: 'en',
    overdue_title: 'Cobros vencidos',
    overdue_total: 'sin cobrar',
    overdue_days: 'días de retraso',
    overdue_reminded: 'Ya reclamado',
    overdue_remind: 'Reclamar',
    overdue_remind_sent: 'Reclamación enviada',
    overdue_remind_error: 'No se pudo enviar la reclamación. Reintenta en unos segundos.',
    overdue_empty: 'Ni un euro vencido. Todo cobrado.',
    issues_title: 'Hay que arreglar',
    issues_hint: 'Medios de pago rotos',
    issues_empty: 'Todos los medios de pago funcionan.',
    issue_returned_debit: 'Domiciliación devuelta por el banco',
    issue_card_expired: 'Tarjeta caducada: el próximo cargo fallará',
    issue_card_expiring: 'La tarjeta caduca antes del cargo siguiente',
    issue_missing_method: 'Cobro automático sin tarjeta ni mandato',
    issue_since: 'desde el',
    issue_until: 'hasta el',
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
    go_billing: 'Ir a facturación',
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
    recurrence_one_off: 'Cobro único',
    recurrence_monthly: 'Mensual',
    recurrence_quarterly: 'Trimestral',
    recurrence_yearly: 'Anual',
    form_client: 'Cliente',
    form_no_clients: 'Aún no tienes clientes',
    form_service: 'Servicio del catálogo',
    form_service_hint: 'Rellena el concepto, el precio y la periodicidad. Luego puedes cambiarlos.',
    form_service_none: 'Sin servicio (concepto libre)',
    form_concept: 'Concepto',
    form_concept_placeholder: 'Ej. Coaching mensual · agosto',
    form_quantity: 'Cantidad',
    form_unit_price: 'Precio unidad (€)',
    form_vat: 'IVA',
    form_withholding: 'Retención IRPF',
    form_recurrence: 'Periodicidad del cobro',
    form_recurrence_hint: 'Si es recurrente, ésta es la primera de la serie.',
    form_due: 'Vencimiento',
    form_due_now: 'Al emitir',
    form_due_days: 'días',
    form_notes: 'Notas para el cliente',
    form_error: 'No se pudo crear la factura. Inténtalo otra vez.',
    form_issue_hint: 'Un borrador se puede editar y borrar; una factura emitida sólo se rectifica.',
    form_save_draft: 'Guardar borrador',
    form_issue: 'Emitir factura',
    form_submitting: 'Emitiendo…',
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
