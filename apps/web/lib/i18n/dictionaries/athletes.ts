// i18n diccionario ATLETAS — copy de las pantallas del roster del entrenador:
// `/athletes` (todos), `/athletes/groups` y `/athletes/requests`.
//
// Copy verbatim de las views `features/athletes/components/*-view.tsx`.
// Mantener orden y estructura idénticos entre locales para que el typecheck detecte gaps.
//
// ⚠️ Solo `es` lleva traducción real. Los otros 6 locales son copia exacta de `es`
// (fallback honesto), igual que el resto de diccionarios: el pipeline TV-559 rellenará
// las traducciones reales más tarde. `i18n:audit` lo reporta como deuda esperada.

import type { Locale } from '../locales';

export type AthletesDict = {
  roster: {
    title: string;
    subtitle_active: string;
    subtitle_new: string;
    sort_label: string;
    sort_load: string;
    sort_compliance: string;
    sort_name: string;
    sort_next: string;
    filter_all: string;
    action_import: string;
    action_filter: string;
    action_add: string;
    stat_total: string;
    stat_total_hint: string;
    stat_active: string;
    stat_active_hint: string;
    stat_risk: string;
    stat_risk_hint: string;
    stat_payment: string;
    col_athlete: string;
    col_signal: string;
    card_load: string;
    card_load_plan: string;
    card_load_unit: string;
    card_sessions: string;
    card_compliance: string;
    card_next: string;
    row_message: string;
    row_schedule: string;
    card_no_next: string;
    card_no_next_short: string;
    card_per_month: string;
    card_overdue: string;
    /** Fase y semana de temporada en la segunda línea de la fila: "Base · sem 9/16". */
    card_season_week: string;
    card_no_season: string;
    empty_title: string;
    empty_body: string;
    empty_filtered_title: string;
    empty_filtered_action: string;
    error_body: string;
    retry: string;
    // ── Barra lateral: la lista de trabajo del entrenador ──
    side_attention: string;
    side_attention_hint: string;
    side_attention_empty: string;
    reason_overload: string;
    reason_risk: string;
    reason_low_compliance: string;
    reason_no_season: string;
    reason_no_plan: string;
    reason_payment: string;
    reason_also_one: string;
    reason_also_many: string;
    side_requests: string;
    side_requests_empty: string;
    side_requests_action: string;
    side_billing: string;
    side_billing_athletes: string;
    side_billing_empty: string;
    side_billing_action: string;
    side_groups: string;
    side_groups_empty: string;
    side_groups_action: string;
    side_members: string;
    side_more: string;
  };
  detail: {
    placeholder: string;
    panel_label: string;
    close: string;
    section_week: string;
    /** Rótulo del control 1 / 2 semanas. */
    week_range: string;
    week_range_one: string;
    week_range_two: string;
    week_this: string;
    week_next: string;
    week_rest: string;
    week_empty: string;
    week_sessions: string;
    week_minutes: string;
    week_load: string;
    week_of_plan: string;
    stat_sessions: string;
    stat_load: string;
    stat_compliance: string;
    stat_streak: string;
    section_plan: string;
    plan_prefix: string;
    billed: string;
    paid: string;
    payment_pending: string;
    section_season: string;
    season_week: string;
    season_of: string;
    season_target: string;
    season_none: string;
    season_create: string;
    section_load: string;
    load_max: string;
    section_upcoming: string;
    minutes: string;
    message: string;
    /** El hilo se está resolviendo contra el servidor antes de navegar. */
    message_opening: string;
    message_error: string;
    view_plan: string;
    section_actions: string;
    action_assign_plan: string;
    action_schedule: string;
    action_report: string;
    /** Facturas de ESTE atleta (Facturación filtrada por su cliente). */
    action_invoices: string;
    // ── Bloques SIN dato porque esa persona no entrena contigo ──
    /** Por qué el bloque Temporada está vacío para un miembro externo. */
    external_season: string;
    /** Por qué el bloque Plan y pagos está vacío para un miembro externo. */
    external_plan: string;
    /** Qué relación tienes con esa persona, en el pie de la ficha. */
    external_footer: string;
  };
  groups: {
    title: string;
    subtitle: string;
    stat_groups: string;
    stat_members: string;
    scope_label: string;
    scope_mine: string;
    scope_discover: string;
    visibility_public: string;
    visibility_private: string;
    members: string;
    /** Singular. Un grupo recien creado tiene UN miembro y decia «1 miembros». */
    members_one: string;
    active_since: string;
    action_create: string;
    action_manage: string;
    action_open: string;
    action_join: string;
    empty_mine: string;
    empty_discover: string;
    error_body: string;
    retry: string;

    /** Alta de un grupo. Antes «Crear grupo» era un botón sin `onClick`. */
    create_title: string;
    create_subtitle: string;
    create_submit: string;
    create_saving: string;
    create_sport: string;
    create_sport_hint: string;
    create_sport_placeholder: string;
    create_sport_loading: string;
    create_sport_error: string;
    create_needs_name: string;
    create_needs_sport: string;
    create_error: string;
    create_error_name_taken: string;
    /** Reutilizados del diálogo de ajustes: son literalmente los mismos campos. */
    settings_cancel: string;
    settings_name: string;
    settings_description: string;
    settings_description_hint: string;
    settings_visibility: string;
    settings_private: string;
    settings_private_hint: string;
    settings_public: string;
    settings_public_hint: string;
  };
  group_detail: {
    back: string;
    members_title: string;
    search_placeholder: string;
    sort_label: string;
    sort_volume: string;
    sort_compliance: string;
    sort_name: string;
    sort_recent: string;
    col_member: string;
    col_compliance: string;
    col_volume: string;
    col_last: string;
    // ── Acciones de la fila de un miembro (las mismas que en el roster) ──
    member_message: string;
    member_schedule: string;
    view_athlete: string;
    role_owner: string;
    role_coach: string;
    role_member: string;
    never: string;
    since: string;
    leaderboard_title: string;
    leaderboard_hint: string;
    stat_members: string;
    stat_activities: string;
    stat_compliance: string;
    invite: string;
    settings: string;
    message_all: string;
    /** Mientras el servidor busca-o-crea el muro del grupo. */
    message_all_opening: string;
    message_all_error: string;
    // ── Ajustes del grupo (PATCH athletes/groups/{id}) ──
    settings_title: string;
    settings_subtitle: string;
    settings_name: string;
    settings_description: string;
    settings_description_hint: string;
    settings_visibility: string;
    settings_private: string;
    settings_public: string;
    settings_public_hint: string;
    settings_private_hint: string;
    settings_save: string;
    settings_saving: string;
    settings_cancel: string;
    settings_error_name: string;
    settings_error_taken: string;
    settings_error_forbidden: string;
    settings_error_generic: string;
    settings_no_changes: string;
    empty_search: string;
    not_found_title: string;
    not_found_body: string;
    error_body: string;
    retry: string;
  };
  invite: {
    title: string;
    subtitle: string;
    identifier_label: string;
    identifier_placeholder: string;
    target_label: string;
    target_coaching: string;
    target_coaching_hint: string;
    target_group: string;
    target_group_hint: string;
    group_label: string;
    // ── Qué acceso se pide (aceptar es el momento en que se concede) ──
    access_label: string;
    access_hint: string;
    access_plan: string;
    access_plan_hint: string;
    access_activities: string;
    access_activities_hint: string;
    access_metrics: string;
    access_metrics_hint: string;
    access_health: string;
    access_health_hint: string;
    access_sensitive: string;
    landing_hint_coaching: string;
    landing_hint_group: string;
    message_label: string;
    message_placeholder: string;
    submit: string;
    submitting: string;
    cancel: string;
    close: string;
    sent_title: string;
    sent_body: string;
    sent_another: string;
    error_not_found: string;
    error_already_invited: string;
    error_already_member: string;
    error_self: string;
    error_generic: string;
    error_required: string;
    // ── Buscador de personas del campo "Correo o usuario" ──
    /** Instrucción del combobox, leída por el lector de pantalla al enfocar. */
    search_hint: string;
    search_loading: string;
    search_empty_title: string;
    search_empty_body: string;
    search_error: string;
    /** Se enseña cuando el servidor recortó: hay más gente, hay que precisar. */
    search_more: string;
    /** Rótulo de la lista de sugerencias (aria-label del listbox). */
    search_results_label: string;
    /** Etiqueta de relación en la fila: por qué no se puede volver a invitar. */
    search_already_athlete: string;
    search_already_invited: string;
    search_self: string;
    /** Confirmación bajo el campo cuando se ha elegido a alguien de la lista. */
    picked_label: string;
    picked_clear: string;
    /** Aviso cuando lo escrito NO es nadie conocido pero sí un correo: se invita igual. */
    free_email_hint: string;
  };
  requests: {
    title: string;
    subtitle_zero: string;
    subtitle_one: string;
    subtitle_many: string;
    invite: string;
    section_pending: string;
    section_sent: string;
    sent_at: string;
    sent_status: string;
    asks_to_join: string;
    // ── A qué se quiere unir ──
    target_group: string;
    target_coaching: string;
    target_members: string;
    view_group: string;
    view_members: string;
    sent_to_group: string;
    sent_to_coaching: string;
    // ── Gente en común ──
    mutual_and: string;
    mutual_more: string;
    level_beginner: string;
    level_intermediate: string;
    level_advanced: string;
    mutual: string;
    accept: string;
    accepting: string;
    reject: string;
    empty_title: string;
    empty_body: string;
    decision_error: string;
    error_body: string;
    retry: string;
  };
};

const es: AthletesDict = {
  roster: {
    title: 'Tus atletas',
    subtitle_active: 'activos de',
    subtitle_new: 'nuevos este mes',
    sort_label: 'Ordenar por',
    sort_load: 'Carga',
    sort_compliance: 'Cumplimiento',
    sort_name: 'Nombre',
    sort_next: 'Próxima sesión',
    filter_all: 'Todos',
    action_import: 'Importar',
    action_filter: 'Filtrar',
    action_add: 'Añadir atleta',
    stat_total: 'Atletas',
    stat_total_hint: 'nuevos este mes',
    stat_active: 'Activos',
    stat_active_hint: 'del total',
    stat_risk: 'En riesgo',
    stat_risk_hint: 'Carga muy por encima del plan',
    stat_payment: 'Pendiente de pago',
    col_athlete: 'Atleta',
    col_signal: 'Qué le pasa',
    card_load: 'Carga 7 días',
    card_load_plan: 'plan',
    card_load_unit: 'Carga',
    card_sessions: 'sesiones',
    card_compliance: 'Cumplimiento',
    card_next: 'Próxima',
    row_message: 'Escribir',
    row_schedule: 'Programar sesión',
    card_no_next: 'Sin sesiones programadas',
    card_no_next_short: 'Sin plan',
    card_per_month: '/mes',
    card_season_week: 'sem',
    card_no_season: 'Sin temporada',
    card_overdue: 'Cuota vencida',
    empty_title: 'Todavía no tienes atletas',
    empty_body:
      'Invita a un deportista o importa tu lista desde otra plataforma con los botones de arriba.',
    empty_filtered_title: 'Ningún atleta con ese deporte',
    empty_filtered_action: 'Quitar el filtro',
    error_body: 'No se pudo cargar tu lista de atletas.',
    retry: 'Reintentar',
    side_attention: 'Requiere tu atención',
    side_attention_hint: 'Por gravedad',
    side_attention_empty: 'Nadie fuera de plan. Todo el roster dentro de sus márgenes.',
    reason_overload: 'Carga por encima del plan',
    reason_risk: 'Marcado en riesgo',
    reason_low_compliance: 'Cumplimiento bajo',
    reason_no_season: 'Sin temporada planificada',
    reason_no_plan: 'Sin sesiones programadas',
    reason_payment: 'Cuota vencida',
    reason_also_one: 'motivo más',
    reason_also_many: 'motivos más',
    side_requests: 'Solicitudes',
    side_requests_empty: 'Sin solicitudes pendientes',
    side_requests_action: 'Revisar solicitudes',
    side_billing: 'Cobros pendientes',
    side_billing_athletes: 'atletas con cuota vencida',
    side_billing_empty: 'Todo cobrado',
    side_billing_action: 'Ir a facturación',
    side_groups: 'Tus grupos',
    side_groups_empty: 'Todavía no gestionas ningún grupo',
    side_groups_action: 'Ver todos',
    side_members: 'miembros',
    side_more: 'más',
  },
  detail: {
    placeholder: 'Elige un atleta para ver su plan, sus pagos y sus próximas sesiones.',
    panel_label: 'Detalle del atleta',
    close: 'Cerrar ficha',
    section_week: 'Semana en curso',
    week_range: 'Ver',
    week_range_one: '1 semana',
    week_range_two: '2 semanas',
    week_this: 'Esta semana',
    week_next: 'Semana siguiente',
    week_rest: 'Descanso',
    week_empty: 'Sin sesiones esta semana',
    week_sessions: 'sesiones',
    week_minutes: 'min',
    week_load: 'carga',
    week_of_plan: 'del plan',
    stat_sessions: 'Sesiones (mes)',
    stat_load: 'Carga semanal',
    stat_compliance: 'Cumplimiento',
    stat_streak: 'Racha',
    section_plan: 'Plan y pagos',
    plan_prefix: 'Plan',
    billed: 'Facturado',
    paid: 'Pagada',
    payment_pending: 'Pendiente',
    section_season: 'Temporada',
    season_week: 'Semana',
    season_of: 'de',
    season_target: 'Objetivo',
    season_none: 'Sin temporada activa',
    season_create: 'Crear temporada',
    section_load: 'Carga · últimos 7 días',
    load_max: 'Máximo',
    section_upcoming: 'Próximas sesiones',
    minutes: 'min',
    message: 'Mensaje',
    message_opening: 'Abriendo…',
    message_error: 'No se pudo abrir la conversación. Vuelve a intentarlo.',
    view_plan: 'Ver plan',
    section_actions: 'Acciones',
    action_assign_plan: 'Asignar plan',
    action_schedule: 'Programar sesión',
    action_report: 'Ver informe',
    action_invoices: 'Facturas',
    external_season:
      'No le llevas la temporada: su periodización no pasa por ti. Sólo compartís grupo.',
    external_plan: 'No es cliente tuyo, así que no hay plan contratado ni cobros suyos aquí.',
    external_footer: 'Está en tu grupo, pero no entrena contigo.',
  },
  groups: {
    title: 'Grupos',
    subtitle: 'Entrena en comunidad y comparte tu progreso',
    stat_groups: 'grupos',
    stat_members: 'miembros',
    scope_label: 'Ámbito de los grupos',
    scope_mine: 'Mis grupos',
    scope_discover: 'Descubre',
    visibility_public: 'Público',
    visibility_private: 'Privado',
    members: 'miembros',
    members_one: 'miembro',
    active_since: 'activa',
    action_create: 'Crear grupo',
    action_manage: 'Gestionar',
    action_open: 'Abrir',
    action_join: 'Unirme',
    empty_mine: 'Todavía no gestionas ningún grupo',
    empty_discover: 'No hay grupos que descubrir',
    error_body: 'No se pudieron cargar los grupos.',
    retry: 'Reintentar',

    create_title: 'Crear un grupo',
    create_subtitle: 'Un sitio donde entrenar con más gente. Podrás invitar después.',
    create_submit: 'Crear grupo',
    create_saving: 'Creando…',
    create_sport: 'Deporte',
    create_sport_hint: 'Sale del catálogo: si falta alguno, se añade ahí.',
    create_sport_placeholder: 'Elige un deporte',
    create_sport_loading: 'Cargando deportes…',
    create_sport_error: 'No se ha podido cargar el catálogo',
    create_needs_name: 'Ponle un nombre',
    create_needs_sport: 'Elige un deporte',
    create_error: 'No se ha podido crear el grupo. Vuelve a intentarlo.',
    create_error_name_taken: 'Ya tienes un grupo con ese nombre.',
    settings_cancel: 'Cancelar',
    settings_name: 'Nombre',
    settings_description: 'Descripción',
    settings_description_hint: 'Opcional. Para qué es el grupo y a quién va dirigido.',
    settings_visibility: 'Quién puede verlo',
    settings_private: 'Privado',
    settings_private_hint: 'Sólo quien esté dentro',
    settings_public: 'Público',
    settings_public_hint: 'Aparece en «Descubre»',
  },
  group_detail: {
    back: 'Grupos',
    members_title: 'Miembros',
    search_placeholder: 'Buscar miembro…',
    sort_label: 'Ordenar por',
    sort_volume: 'Volumen',
    sort_compliance: 'Cumplimiento',
    sort_name: 'Nombre',
    sort_recent: 'Actividad reciente',
    col_member: 'Miembro',
    col_compliance: 'Cumplimiento',
    col_volume: 'Volumen semanal',
    col_last: 'Última actividad',
    member_message: 'Escribir',
    member_schedule: 'Programar sesión',
    view_athlete: 'Abrir su ficha de atleta',
    role_owner: 'Propietario',
    role_coach: 'Entrenador',
    role_member: 'Miembro',
    never: 'Sin actividad',
    since: 'desde',
    leaderboard_title: 'Tabla del club · esta semana',
    leaderboard_hint: 'Volumen acumulado de los últimos 7 días',
    stat_members: 'Miembros',
    stat_activities: 'Actividades esta semana',
    stat_compliance: 'Cumplimiento medio',
    invite: 'Invitar',
    settings: 'Ajustes',
    message_all: 'Mensaje al grupo',
    message_all_opening: 'Abriendo…',
    message_all_error: 'No se pudo abrir el muro del grupo. Inténtalo otra vez.',
    settings_title: 'Ajustes del grupo',
    settings_subtitle: 'Lo que cambies aquí lo ven todos sus miembros.',
    settings_name: 'Nombre',
    settings_description: 'Descripción',
    settings_description_hint: 'Para qué es el grupo y cómo se entrena en él.',
    settings_visibility: 'Visibilidad',
    settings_private: 'Privado',
    settings_public: 'Público',
    settings_public_hint: 'Aparece en Descubrir: cualquiera puede pedir entrar.',
    settings_private_hint: 'No aparece en Descubrir: sólo se entra por invitación.',
    settings_save: 'Guardar',
    settings_saving: 'Guardando…',
    settings_cancel: 'Cancelar',
    settings_error_name: 'El grupo necesita un nombre.',
    settings_error_taken: 'Ya tienes otro grupo con ese nombre.',
    settings_error_forbidden: 'Sólo el propietario del grupo puede cambiar sus ajustes.',
    settings_error_generic: 'No se pudieron guardar los ajustes. Inténtalo otra vez.',
    settings_no_changes: 'No has cambiado nada todavía.',
    empty_search: 'Ningún miembro coincide con la búsqueda',
    not_found_title: 'Este grupo ya no existe',
    not_found_body: 'Puede que lo hayan eliminado o que hayas salido de él.',
    error_body: 'No se pudo cargar el grupo.',
    retry: 'Reintentar',
  },
  invite: {
    title: 'Invitar a un deportista',
    subtitle: 'Le llegará una invitación y entrará en tu roster cuando la acepte.',
    identifier_label: 'Correo o usuario',
    identifier_placeholder: 'nombre@correo.com o @usuario',
    target_label: 'A qué le invitas',
    target_coaching: 'A entrenar contigo',
    target_coaching_hint: 'Entra en tu lista de atletas',
    target_group: 'A un grupo',
    target_group_hint: 'Entra sólo en ese grupo',
    group_label: 'Grupo',
    access_label: 'Qué necesitarás ver',
    access_hint: 'Lo concede al aceptar, y puede retirártelo cuando quiera.',
    access_plan: 'Plan',
    access_plan_hint: 'Programarle sesiones y ver su temporada.',
    access_activities: 'Actividades',
    access_activities_hint: 'Ver lo que ha entrenado y cómo lo ejecutó.',
    access_metrics: 'Métricas',
    access_metrics_hint: 'Sus umbrales y curvas de rendimiento.',
    access_health: 'Salud',
    access_health_hint: 'Su peso, su sueño, su fatiga y sus lesiones.',
    access_sensitive: 'Dato sensible',
    landing_hint_coaching:
      'Al aceptar entra en tu lista de atletas. La temporada la creas tú desde su ficha.',
    landing_hint_group: 'Al aceptar entra en el grupo y empieza a recibir su muro.',
    message_label: 'Mensaje (opcional)',
    message_placeholder: 'Escríbele dos líneas: se lee antes de aceptar.',
    submit: 'Enviar invitación',
    submitting: 'Enviando…',
    cancel: 'Cancelar',
    close: 'Cerrar',
    sent_title: 'Invitación enviada',
    sent_body: 'La verás en Solicitudes, en "Invitaciones enviadas", hasta que conteste.',
    sent_another: 'Invitar a otro',
    error_not_found: 'No encontramos a nadie con ese correo o usuario. Revísalo.',
    error_already_invited: 'Ya le has invitado y todavía no ha contestado.',
    error_already_member: 'Ya entrena contigo.',
    error_self: 'Ese eres tú.',
    error_generic: 'No se pudo enviar la invitación. Inténtalo otra vez.',
    error_required: 'Escribe un correo o un usuario.',
    search_hint: 'Escribe un nombre y elige de la lista, o pega un correo entero.',
    search_loading: 'Buscando…',
    search_empty_title: 'Nadie con ese nombre',
    search_empty_body: 'Si tienes su correo entero, escríbelo: le invitamos igual.',
    search_error: 'No se pudo buscar. Puedes escribir el correo entero y enviar igual.',
    search_more: 'Hay más gente. Escribe alguna letra más.',
    search_results_label: 'Personas encontradas',
    search_already_athlete: 'Ya entrena contigo',
    search_already_invited: 'Invitación pendiente',
    search_self: 'Eres tú',
    picked_label: 'Invitarás a',
    picked_clear: 'Quitar',
    free_email_hint: 'No está en TrainingView: le llegará una invitación por correo.',
  },
  requests: {
    title: 'Solicitudes',
    subtitle_zero: 'No tienes solicitudes pendientes',
    subtitle_one: 'solicitud pendiente de revisar',
    subtitle_many: 'solicitudes pendientes de revisar',
    invite: 'Invitar deportista',
    section_pending: 'Pendientes',
    section_sent: 'Invitaciones enviadas',
    sent_at: 'enviada',
    sent_status: 'Pendiente',
    asks_to_join: 'Solicita unirse',
    target_group: 'Quiere unirse a',
    target_coaching: 'Quiere entrenar contigo',
    target_members: 'miembros',
    view_group: 'Ver grupo',
    view_members: 'Ver miembros',
    sent_to_group: 'Invitación a',
    sent_to_coaching: 'Invitación a entrenar contigo',
    mutual_and: 'y',
    mutual_more: 'más',
    level_beginner: 'Nivel iniciación',
    level_intermediate: 'Nivel intermedio',
    level_advanced: 'Nivel avanzado',
    mutual: 'conocidos en común',
    accept: 'Aceptar',
    accepting: 'Aceptando…',
    reject: 'Rechazar',
    empty_title: 'Todo revisado',
    empty_body: 'Cuando alguien pida entrenar contigo aparecerá aquí.',
    decision_error:
      'No se pudo guardar la decisión. La solicitud sigue pendiente: inténtalo otra vez.',
    error_body: 'No se pudieron cargar las solicitudes.',
    retry: 'Reintentar',
  },
};

// Fallback honesto: los 6 locales restantes apuntan a `es` hasta que el pipeline
// TV-559 inyecte las traducciones reales. No se traducen a máquina.
export const ATHLETES_DICTIONARIES: Record<Locale, AthletesDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
