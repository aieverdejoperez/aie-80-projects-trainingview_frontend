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
    /** Formulario de alta de cliente. */
    form_title: string;
    form_close: string;
    form_cancel: string;
    form_create: string;
    form_name: string;
    form_name_placeholder: string;
    form_email: string;
    form_email_placeholder: string;
    form_email_hint: string;
    form_email_invalid: string;
    form_email_taken: string;
    form_invite: string;
    form_invite_label: string;
    form_invite_on: string;
    form_invite_off: string;
    form_born_lead: string;
    form_next_step: string;
    form_error: string;
    /** Ficha del cliente. */
    back_to_clients: string;
    detail_not_found: string;
    detail_lifecycle: string;
    detail_current_stage: string;
    detail_ltv: string;
    detail_plan: string;
    detail_seniority: string;
    detail_renews: string;
    detail_sessions: string;
    detail_sessions_hint: string;
    detail_subscriptions: string;
    detail_mrr_hint: string;
    detail_subscribe: string;
    detail_no_subscriptions: string;
    detail_action_error: string;
    risk_high_notice: string;
    /** Estado y acciones de una suscripción. */
    sub_status_active: string;
    sub_status_past_due: string;
    sub_status_paused: string;
    sub_status_canceled: string;
    sub_automatic: string;
    sub_manual: string;
    sub_payment_broken: string;
    sub_next: string;
    sub_pause: string;
    sub_resume: string;
    sub_cancel: string;
    /** Métodos de cobro (mismo vocabulario que el Resumen). */
    method_direct_debit: string;
    method_card: string;
    method_transfer: string;
    method_cash: string;
    /** Alta de suscripción (contratarle un servicio al cliente). */
    subscribe_title: string;
    subscribe_confirm: string;
    subscribe_service: string;
    subscribe_price: string;
    subscribe_list_price: string;
    subscribe_first_charge: string;
    subscribe_discount_reason: string;
    subscribe_discount_hint: string;
    subscribe_discount_placeholder: string;
    subscribe_method: string;
    subscribe_automatic: string;
    subscribe_automatic_on: string;
    subscribe_automatic_off: string;
    subscribe_no_services: string;
    subscribe_error: string;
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
    archive: string;
    publish: string;
    summary_catalog: string;
    summary_active: string;
    summary_recurring: string;
    /** Cuánta gente hay dentro del servicio y cuántas plazas quedan. */
    subscribers: string;
    subscribers_of: string;
    places: string;
    full: string;
    /** Borrado rechazado: el servicio tiene suscripciones detrás. */
    delete_blocked_title: string;
    delete_blocked_body: string;
    delete_blocked_dismiss: string;
    /** Formulario de alta/edición. */
    form_title_new: string;
    form_title_edit: string;
    form_close: string;
    form_cancel: string;
    form_create: string;
    form_save: string;
    form_name: string;
    form_name_placeholder: string;
    form_description: string;
    form_description_hint: string;
    form_price: string;
    form_price_monthly_equiv: string;
    form_currency: string;
    form_period: string;
    form_capacity: string;
    form_capacity_hint: string;
    form_capacity_limited: string;
    form_capacity_places: string;
    form_capacity_taken: string;
    form_capacity_error: string;
    form_published: string;
    form_published_on: string;
    form_published_off: string;
    form_hint_published: string;
    form_hint_draft: string;
    /** La decisión de qué hacer con quien ya paga cuando cambia el precio. */
    form_price_change_title: string;
    form_price_change_body: string;
    form_price_only_new: string;
    form_price_also_existing: string;
    form_price_warning: string;
    form_error: string;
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
    /** Llegada desde la ficha de un atleta: el listado viene filtrado por su cliente. */
    client_filter_label: string;
    client_filter_clear: string;
    empty_client: string;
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
    period: string;
    months: string;
    /** Cinta de cifras de cabecera. */
    kpi_total: string;
    kpi_months: string;
    kpi_average: string;
    kpi_average_hint: string;
    kpi_delta: string;
    kpi_delta_hint: string;
    kpi_mrr: string;
    kpi_mrr_hint: string;
    kpi_collected: string;
    kpi_collected_hint: string;
    /** 1 — cómo evoluciona el ingreso. */
    revenue_title: string;
    revenue_hint: string;
    chart_average: string;
    chart_forecast: string;
    chart_open_month: string;
    chart_legend_open: string;
    chart_legend_average: string;
    col_month: string;
    col_amount: string;
    /** 2 — previsión. */
    forecast_title: string;
    forecast_hint: string;
    forecast_risk_title: string;
    forecast_risk_empty: string;
    forecast_risk_of_mrr: string;
    forecast_risk_subs: string;
    /** 3 — facturado frente a cobrado. */
    collection_title: string;
    collection_invoiced: string;
    collection_collected: string;
    collection_outstanding: string;
    collection_overdue: string;
    collection_rectified: string;
    collection_rectified_hint: string;
    collection_invoices: string;
    collection_meter_label: string;
    collection_meter_collected: string;
    collection_meter_hint: string;
    /** 4 — quién se va. */
    churn_title: string;
    churn_new: string;
    churn_lost: string;
    churn_net: string;
    churn_total_new: string;
    churn_total_lost: string;
    churn_retention: string;
    churn_avg_retention: string;
    /** 5 — qué servicio compensa. */
    services_title: string;
    services_hint: string;
    services_archived: string;
    col_service: string;
    col_clients: string;
    col_ticket: string;
    col_mrr: string;
    col_share: string;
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
    form_title: 'Nuevo cliente',
    form_close: 'Cerrar',
    form_cancel: 'Cancelar',
    form_create: 'Crear cliente',
    form_name: 'Nombre y apellidos',
    form_name_placeholder: 'Marta Ferrer',
    form_email: 'Correo',
    form_email_placeholder: 'marta@ejemplo.com',
    form_email_hint: 'Por aquí le llegan la invitación y las facturas.',
    form_email_invalid: 'Ese correo no tiene una forma válida.',
    form_email_taken: 'Ya tienes un cliente con ese correo. Búscalo en la cartera.',
    form_invite: 'Invitación',
    form_invite_label: 'Invitarle a la plataforma',
    form_invite_on: 'Le enviamos un correo para que se registre y complete su ficha.',
    form_invite_off: 'Alta manual: los datos son los que has escrito tú.',
    form_born_lead: 'Entra como contacto hasta que contrate algo.',
    form_next_step:
      'Al guardarlo se abrirá su ficha: es donde le contratas un servicio y deja de ser un contacto para pasar a ser un cliente que paga.',
    form_error: 'No se pudo crear el cliente. Reintenta en unos segundos.',
    back_to_clients: 'Cartera de clientes',
    detail_not_found: 'Este cliente no existe o ya no está en tu cartera.',
    detail_lifecycle: 'Ciclo de vida',
    detail_current_stage: 'Ahora:',
    detail_ltv: 'Valor total',
    detail_plan: 'Plan',
    detail_seniority: 'Antigüedad',
    detail_renews: 'Renueva',
    detail_sessions: 'Sesiones',
    detail_sessions_hint: 'últimos 30 días',
    detail_subscriptions: 'Servicios contratados',
    detail_mrr_hint: 'al mes',
    detail_subscribe: 'Contratar servicio',
    detail_no_subscriptions: 'Todavía no tiene nada contratado. Hasta que lo tenga, no factura.',
    detail_action_error: 'No se pudo completar la acción. Reintenta en unos segundos.',
    risk_high_notice: 'Riesgo alto de fuga',
    sub_status_active: 'Activa',
    sub_status_past_due: 'Impagada',
    sub_status_paused: 'En pausa',
    sub_status_canceled: 'De baja',
    sub_automatic: 'se cobra sola',
    sub_manual: 'cobro manual',
    sub_payment_broken: 'Medio de pago roto',
    sub_next: 'Próximo',
    sub_pause: 'Pausar',
    sub_resume: 'Reanudar',
    sub_cancel: 'Dar de baja',
    method_direct_debit: 'Domiciliación',
    method_card: 'Tarjeta',
    method_transfer: 'Transferencia',
    method_cash: 'Efectivo',
    subscribe_title: 'Contratar servicio a',
    subscribe_confirm: 'Contratar',
    subscribe_service: 'Servicio',
    subscribe_price: 'Precio pactado',
    subscribe_list_price: 'En catálogo:',
    subscribe_first_charge: 'Primer cargo',
    subscribe_discount_reason: 'Motivo del descuento',
    subscribe_discount_hint:
      'Obligatorio: un precio por debajo del catálogo sin motivo es una rebaja que dentro de un año nadie sabrá explicar.',
    subscribe_discount_placeholder: 'Precio de lanzamiento',
    subscribe_method: 'Cómo se cobra',
    subscribe_automatic: 'Cobro automático',
    subscribe_automatic_on: 'El dinero entra solo cada ciclo.',
    subscribe_automatic_off:
      'La transferencia y el efectivo no se cobran solos: hay que ir a por ellos.',
    subscribe_no_services:
      'No hay servicios que contratarle: o no tienes ninguno a la venta, o ya tiene todos los que ofreces.',
    subscribe_error: 'No se pudo contratar el servicio. Reintenta en unos segundos.',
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
    archive: 'Archivar',
    publish: 'Volver a publicar',
    summary_catalog: 'en catálogo',
    summary_active: 'a la venta',
    summary_recurring: 'recurrentes',
    subscribers: 'contratados',
    subscribers_of: 'de',
    places: 'plazas',
    full: 'Completo',
    delete_blocked_title: 'Este servicio no se puede borrar:',
    delete_blocked_body:
      'personas lo tienen o lo han tenido contratado y sus facturas lo referencian. Archívalo para dejar de venderlo sin tocar a quien ya paga.',
    delete_blocked_dismiss: 'Entendido',
    form_title_new: 'Nuevo servicio',
    form_title_edit: 'Editar servicio',
    form_close: 'Cerrar',
    form_cancel: 'Cancelar',
    form_create: 'Crear servicio',
    form_save: 'Guardar cambios',
    form_name: 'Nombre',
    form_name_placeholder: 'Plan Maratón 12 semanas',
    form_description: 'Descripción',
    form_description_hint: 'Lo que el cliente lee antes de contratarlo.',
    form_price: 'Precio',
    form_price_monthly_equiv: 'al mes equivalente',
    form_currency: 'Moneda',
    form_period: 'Periodicidad de cobro',
    form_capacity: 'Plazas',
    form_capacity_hint: 'Sin límite: puede contratarlo cualquiera.',
    form_capacity_limited: 'Limitar plazas',
    form_capacity_places: 'Número de plazas',
    form_capacity_taken: 'ocupadas ahora',
    form_capacity_error: 'No puedes dejar menos plazas de las que ya están ocupadas:',
    form_published: 'Disponibilidad',
    form_published_on: 'A la venta',
    form_published_off: 'Archivado',
    form_hint_published: 'Se podrá contratar en cuanto lo guardes.',
    form_hint_draft: 'Nadie podrá contratarlo, pero quien ya lo tenga sigue igual.',
    form_price_change_title: 'Estás cambiando el precio',
    form_price_change_body: 'personas lo tienen contratado ahora mismo a',
    form_price_only_new: 'Solo para nuevos',
    form_price_also_existing: 'También a los actuales',
    form_price_warning: 'Se les avisará del cambio y su próximo cargo pasará a ser de',
    form_error: 'No se pudo guardar el servicio. Reintenta en unos segundos.',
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
    client_filter_label: 'Facturas de',
    client_filter_clear: 'Ver todas',
    empty_client: 'Este cliente todavía no tiene facturas emitidas.',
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
    // «Reportes» era un calco del inglés en una app en español, y además no es lo que dice
    // la pestaña de navegación. Un rótulo, un nombre.
    title: 'Informes',
    subtitle: 'De dónde viene tu ingreso, quién se va y qué vas a cobrar el mes que viene.',
    period: 'Periodo:',
    months: 'meses',
    kpi_total: 'Facturado',
    kpi_months: 'meses',
    kpi_average: 'Media mensual',
    kpi_average_hint: 'Solo meses cerrados',
    kpi_delta: 'Último mes',
    kpi_delta_hint: 'Frente al anterior',
    kpi_mrr: 'Recurrente',
    kpi_mrr_hint: 'Ya contratado, al mes',
    kpi_collected: 'Cobrado',
    kpi_collected_hint: 'De lo que has emitido',
    revenue_title: 'Cómo evoluciona el ingreso',
    revenue_hint: 'El mes en curso y el siguiente son previsión',
    chart_average: 'Media',
    chart_forecast: 'previsión',
    chart_open_month: 'mes sin cerrar',
    chart_legend_open: 'Mes abierto o previsión',
    chart_legend_average: 'Media del periodo',
    col_month: 'Mes',
    col_amount: 'Importe',
    forecast_title: 'Previsión de',
    forecast_hint:
      'No es una proyección de la curva: es el ingreso que ya tienes contratado y que volverá salvo baja.',
    forecast_risk_title: 'Lo que puede fallar',
    forecast_risk_empty: 'Ningún medio de pago roto: la previsión no tiene grietas.',
    forecast_risk_of_mrr: 'del recurrente',
    forecast_risk_subs: 'suscripciones con el medio de pago roto o por caducar.',
    collection_title: 'Facturado frente a cobrado',
    collection_invoiced: 'emitido',
    collection_collected: 'Cobrado',
    collection_outstanding: 'Pendiente en plazo',
    collection_overdue: 'Vencido',
    collection_rectified: 'Rectificado',
    collection_rectified_hint: 'anulado, no es deuda',
    collection_invoices: 'facturas',
    collection_meter_label: 'Parte de lo emitido que ya se ha cobrado',
    collection_meter_collected: 'cobrado',
    collection_meter_hint: 'Emitir no es cobrar: el resto sigue fuera.',
    churn_title: 'Quién entra y quién se va',
    churn_new: 'Altas',
    churn_lost: 'Bajas',
    churn_net: 'neto',
    churn_total_new: 'altas',
    churn_total_lost: 'bajas',
    churn_retention: 'Retención',
    churn_avg_retention: 'de retención media',
    services_title: 'Qué servicio compensa',
    services_hint: 'Medido en ingreso recurrente al mes, para poder comparar mensuales con anuales',
    services_archived: 'Archivado',
    col_service: 'Servicio',
    col_clients: 'Clientes',
    col_ticket: 'Ticket medio',
    col_mrr: 'Al mes',
    col_share: 'Cuota',
    error: 'No se pudieron cargar los informes. Reintenta en unos segundos.',
    empty: 'Aún no hay datos suficientes para generar informes.',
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
