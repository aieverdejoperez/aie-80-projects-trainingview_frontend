// i18n diccionario PLANNING — keys consumidas por las pantallas del feature planning
// (calendar / activities / library / seasons / my-coaches / my-team). Una sección por
// pantalla. Mantener orden y estructura idénticos entre locales para que el typecheck
// detecte gaps.
//
// NOTA (Carles): los locales en/ca/fr/de/it/pt son por ahora COPIA del español (es) —
// fallback hasta que llegue la traducción real (TV-559 build-sync multi-locale). No se
// inventan traducciones; se replica `es` para no romper el contrato Record<Locale, …>.

import type { Locale } from '../locales';

export type PlanningDict = {
  calendar: {
    title: string;
    subtitle: string;
    selector_label: string;
    selector_group_label: string;
    new_calendar: string;
    new_session: string;
    default_suffix: string;
    sync_loading: string;
    sync_error: string;
    empty_range: string;
    summary_title: string;
    summary_loading: string;
    stat_volume: string;
    stat_time: string;
    stat_load: string;
    by_block: string;
    load_prefix: string;
    events_one: string;
    events_other: string;
    hint_loading: string;
    hint_error: string;
    hint_ok: string;
    // ── Diseño de MES + detalle del día (Figma 16893-16509) ──────────────────
    no_calendar: string;
    calendar_prev: string;
    calendar_next: string;
    view_tabs_label: string;
    tab_schedule: string;
    tab_week: string;
    tab_month: string;
    session_one: string;
    session_other: string;
    load_alta: string;
    load_media: string;
    load_baja: string;
    day_loading: string;
    day_empty: string;
    /** Cerrar el panel del día y devolver el ancho al calendario. */
    day_hide: string;
    rest: string;
    day_sessions: string;
    day_no_sessions: string;
    day_zones: string;
    drop_here: string;
    /** Flechas de navegación del planificador: rotulan la unidad que mueven. */
    week_prev: string;
    week_next: string;
    month_prev: string;
    month_next: string;
    /** Hover de la zona de soltar: la acción real es crear una sesión ese día. */
    add_activity: string;
    /** Hero del planificador cuando NO hay próxima sesión (no se inventa ninguna). */
    no_next_session: string;
    no_next_session_hint: string;
    week_load: string;
    week_completed: string;
    /** Tirar una sesión arrastrándola fuera de los días del planificador. */
    discard_hint: string;
    discard_title: string;
    discard_body: string;
    discard_dont_ask: string;
    discard_cancel: string;
    discard_confirm: string;
    day_form: string;
    form_fitness: string;
    form_fatigue: string;
    form_freshness: string;
    table_zone: string;
    table_time: string;
    table_distance: string;
    visibility_public: string;
    visibility_private: string;
    visibility_inherit: string;
    visibility_loading: string;
    visibility_saving: string;
    visibility_error: string;
    visibility_activity_label: string;
    visibility_origin_activity: string;
    visibility_origin_planification: string;
    visibility_origin_season: string;
    visibility_origin_safe_default: string;
    visibility_safe_default: string;
  };
  activities: {
    back_to_calendar: string;
    title: string;
    subtitle_schedule: string;
    subtitle_overview: string;
    search_placeholder: string;
    clear_search: string;
    filter_by_category: string;
    tab_all: string;
    empty_title: string;
    empty_body: string;
    reset_filters: string;
    activity_one: string;
    activity_other: string;
    hint_loading: string;
    hint_error: string;
    hint_ok: string;
  };
  library: {
    eyebrow: string;
    title: string;
    subtitle: string;
    search_placeholder: string;
    search_label: string;
    error: string;
    empty_search: string;
    empty: string;
    open: string;
    min_suffix: string;
    kind_activity: string;
    kind_session: string;
    kind_workout: string;
    kind_plan: string;
    /** Pestañas del catálogo y acciones de cabecera. */
    tab_activities: string;
    tab_sessions: string;
    tab_plans: string;
    filter_all: string;
    generate_with_siku: string;
    new_session: string;
    /** Tarjeta de sesión abierta: totales, resumen y acciones. */
    edit: string;
    use_session: string;
    summary_title: string;
    zone_time: string;
    by_sport: string;
    actions: string;
    action_schedule: string;
    action_assign: string;
    action_duplicate: string;
    action_share: string;
    total_activities: string;
    total_duration: string;
    total_load: string;
    total_transitions: string;
    total_shape: string;
    transition: string;
    scope_own: string;
    scope_team: string;
    multisport: string;
    session_total: string;
    m_distance: string;
    m_duration: string;
    m_pace: string;
    m_hr: string;
    m_tss: string;
    m_series: string;
    m_rest: string;
    m_rpe: string;
    /** Árbol de bloques de una actividad: abrir/cerrar el detalle de un bloque. */
    work_expand: string;
    work_collapse: string;
  };
  // R014 · Mis Coaches — quién me entrena y QUÉ VE DE MÍ. Los textos de `access_*`
  // no son decorativos: son la etiqueta de un permiso que el atleta concede o retira.
  my_coaches: {
    eyebrow: string;
    title: string;
    subtitle: string;
    invite: string;
    error: string;
    empty: string;
    no_disciplines: string;
    retry: string;
    rel_active: string;
    rel_invited: string;
    rel_past: string;
    /** Resumen de cabecera. `{count}` interpolado. */
    summary_active: string;
    summary_pending: string;
    summary_past: string;
    /** La direccion de la relacion, dicha EN PANTALLA: es lo que distingue este lado
     *  del otro. Hasta ahora solo estaba escrito en un comentario de codigo. */
    panel_direction: string;
    count_active: string;
    count_active_plural: string;
    count_pending_label: string;
    count_pending_label_plural: string;
    count_past: string;
    count_past_plural: string;
    summary_active_one: string;
    summary_pending_one: string;
    summary_past_one: string;
    section_requests: string;
    section_active: string;
    section_invited: string;
    section_past: string;
    /**
     * Secciones por ÁMBITO. El `_hint` no es decoración: dice la CONSECUENCIA de estar en
     * esa sección, que es lo que convierte un título en algo comprobable.
     */
    scope_all: string;
    scope_all_hint: string;
    scope_season_hint: string;
    scope_undeclared: string;
    scope_undeclared_hint: string;
    scope_past: string;
    /** Qué es esta pantalla frente a Teams: una lista es «los que me ven», otra «los que veo». */
    vs_team: string;
    request_wants: string;
    request_athletes: string;
    request_athletes_one: string;
    request_mutuals: string;
    request_accept: string;
    request_reject: string;
    access_title: string;
    access_none: string;
    access_plan: string;
    access_activities: string;
    access_metrics: string;
    access_health: string;
    since: string;
    span: string;
    sessions_planned: string;
    sessions_planned_one: string;
    last_activity: string;
    never_active: string;
    invited_on: string;
    expires_in: string;
    expires_today: string;
    expired: string;
    ended_on: string;
    action_message: string;
    action_access: string;
    action_end: string;
    action_resend: string;
    action_cancel: string;
    action_reinvite: string;
    /**
     * Las DOS PREGUNTAS de la pantalla, una por pestaña: «a quién tengo» y «qué ve cada
     * uno». La segunda no se puede contestar desde la primera sin abrir el modal de
     * permisos de cada persona, una por una.
     */
    tabs_label: string;
    tab_people: string;
    tab_matrix: string;
    /**
     * Matriz personas × ámbitos. `health_*` va aparte del resto porque la salud es
     * categoría especial (RGPD art. 9) y es la pregunta que trae aquí a la gente.
     */
    matrix: {
      title: string;
      subtitle: string;
      col_person: string;
      health_flag: string;
      health_none: string;
      health_some: string;
      health_some_one: string;
      health_pending: string;
      yes: string;
      no: string;
      pending: string;
      row_pending: string;
      /**
       * Etiqueta accesible de la casilla: dice a QUIÉN se le retira QUÉ Y DÓNDE. El
       * "dónde" no es adorno: sin él, dos casillas de la misma persona en dos temporadas
       * distintas se anuncian igual y quien navega a ciegas no puede saber cuál pulsa.
       */
      cell_revoke: string;
      empty: string;
      /**
       * Cabecera de cada bloque de la tabla: SOBRE QUÉ alcanza lo que hay debajo.
       *
       * Es la corrección de un error grave: la matriz listaba a cada persona una sola vez
       * con cuatro permisos, sin decir sobre qué temporada, así que un preparador invitado
       * a UNA temporada se leía como si viera todas. El permiso es (persona × ámbito ×
       * recurso) y la tabla tiene que enseñar los tres.
       */
      section_all: string;
      section_all_hint: string;
      section_season_hint: string;
      /** «Ana Ferrández (todo tu entrenamiento)» en el recuento de salud. */
      health_where: string;
      /** Una persona viva sin ninguna concesión: existe la relación, no el acceso. */
      section_none: string;
      section_none_hint: string;
    };
    /**
     * LA FICHA DE UNA PERSONA, abierta. Contesta cuatro preguntas en este orden: quién
     * es · qué ve de ti · sobre qué temporadas · QUÉ HA HECHO.
     *
     * `activity_*` es lo nuevo de verdad: hasta ahora la fila sólo sabía decir cuándo
     * alguien ESCRIBIÓ («tocó tu plan»), y «miró tu peso» —que es otra pregunta— no se
     * decía en ninguna parte. Y `activity_empty_*` no puede ser un «sin actividad» a
     * secas: el registro de autoría no existe todavía en el modelo, y callarlo haría
     * creer que esa persona no ha hecho nada.
     */
    person_panel: {
      aria: string;
      close: string;
      /** Botón de la fila que abre la ficha. `open_aria` dice de quién. */
      open: string;
      open_aria: string;
      who_title: string;
      no_kind: string;
      scope_title: string;
      scope_season_hint: string;
      activity_title: string;
      activity_subtitle: string;
      activity_error: string;
      /** `{count}` entradas enseñadas cuando el servidor dice que hay más. */
      activity_more: string;
      activity_empty_title: string;
      activity_empty_body: string;
      /** Marca la LECTURA frente a la escritura: no cambió nada, lo consultó. */
      read_flag: string;
      /** Qué hizo, una por `AuthoredAction`. */
      action_session_created: string;
      action_session_updated: string;
      action_session_deleted: string;
      action_plan_activated: string;
      action_metric_recorded: string;
      action_read: string;
      /** Cuando quien actuó no fue la persona sino el asistente o el propio sistema. */
      actor_siku: string;
      actor_system: string;
    };
    invite_modal: {
      title: string;
      subtitle: string;
      email_label: string;
      email_placeholder: string;
      /** QUÉ ES la persona. Primera pregunta: decide si se piden deportes o no. */
      kind_label: string;
      kind_options: Record<
        | 'head_coach'
        | 'assistant_coach'
        | 'strength_coach'
        | 'physio'
        | 'nutritionist'
        | 'psychologist'
        | 'physician'
        | 'other',
        string
      >;
      kind_no_sports_hint: string;
      sports_label: string;
      /** Rotulos de los DOS grupos del catalogo: deportes y especialidades. El
       *  catalogo los distingue con `type` y hasta ahora se listaban mezclados. */
      group_sports: string;
      group_specialties: string;
      /** A QUÉ se le invita: todo mi entrenamiento o una temporada concreta. */
      target_label: string;
      target_coaching: string;
      target_coaching_hint: string;
      target_season: string;
      target_season_hint: string;
      season_label: string;
      season_none: string;
      error_season: string;
      access_label: string;
      /** Lo que pasa al aceptar: sin esto la invitación no dice a dónde lleva. */
      landing_hint_coaching: string;
      landing_hint_season: string;
      message_label: string;
      message_placeholder: string;
      cancel: string;
      submit: string;
      submitting: string;
      error_email: string;
      error_sports: string;
      error_submit: string;
    };
    access_modal: {
      title: string;
      subtitle: string;
      hint_plan: string;
      hint_activities: string;
      hint_metrics: string;
      hint_health: string;
      /**
       * SOBRE QUÉ alcanza lo que se está editando. El modal cambia UNA concesión, no «los
       * permisos de esta persona»: sin decir el ámbito, cuatro interruptores se leen como
       * globales y se retira de menos creyendo haber retirado de todo.
       */
      scope_label: string;
      scope_all_hint: string;
      scope_season_hint: string;
      cancel: string;
      submit: string;
      submitting: string;
      error_submit: string;
    };
    /**
     * DAR ACCESO A OTRA TEMPORADA a alguien que ya está en tu equipo.
     *
     * Era el hueco que dejaba el modelo a medias: se podían cambiar los permisos de un
     * ámbito existente y retirarlo, pero no ELEGIR a qué temporadas o calendarios entra
     * una persona. Sin esto, ampliar el alcance de alguien obligaba a volver a invitarlo.
     */
    add_grant_modal: {
      title: string;
      subtitle: string;
      scope_label: string;
      access_label: string;
      season_hint: string;
      /** Ya tiene todos los ámbitos posibles: no es un error, es que no queda nada. */
      nothing_left: string;
      /** Conceder un ámbito sin ningún permiso dentro no concede nada. */
      pick_one: string;
      cancel: string;
      submit: string;
      submitting: string;
      error_submit: string;
      /** Botón que lo abre, en la tarjeta de la persona. */
      open: string;
      /** Retirar UNA temporada sin terminar la relación. */
      remove: string;
      remove_aria: string;
    };
    end_modal: {
      title: string;
      message: string;
      message_invite: string;
      cancel: string;
      submit: string;
      submit_invite: string;
      submitting: string;
      error_submit: string;
    };
  };
  // R015 · Mi Equipo — el roster de la temporada. `compliance_*` mide al atleta contra
  // el plan que se le puso, que es lo que un entrenador viene a mirar aquí.
  my_team: {
    eyebrow: string;
    title_default: string;
    subtitle: string;
    invite: string;
    error: string;
    empty: string;
    retry: string;
    role_athlete: string;
    role_assistant_coach: string;
    role_staff: string;
    status_active: string;
    status_invited: string;
    summary_athletes: string;
    summary_athletes_one: string;
    summary_technical: string;
    /** La direccion de la relacion, dicha en pantalla. */
    panel_direction: string;
    count_athlete: string;
    count_athlete_plural: string;
    count_technical_label: string;
    count_pending_label: string;
    count_pending_label_plural: string;
    summary_pending: string;
    summary_pending_one: string;
    section_athletes: string;
    section_assistants: string;
    section_staff: string;
    section_pending: string;
    compliance_label: string;
    compliance_value: string;
    compliance_none: string;
    last_activity: string;
    never_active: string;
    next_session: string;
    no_next_session: string;
    permission_edit: string;
    permission_view: string;
    covers: string;
    covers_one: string;
    covers_all: string;
    joined: string;
    invited_on: string;
    /** Ámbito de una invitación cuando NO es a una temporada concreta. */
    scope_team: string;
    /** Confirmacion y fallo del reenvio de una invitacion. */
    resend_ok: string;
    resend_error: string;
    expires_in: string;
    expires_today: string;
    expired: string;
    action_message: string;
    action_calendar: string;
    action_permissions: string;
    action_remove: string;
    action_resend: string;
    action_cancel: string;
    work: {
      title: string;
      title_no_season: string;
      none: string;
      pending: string;
      pending_one: string;
      up_to_date: string;
      section_pending: string;
      section_pending_one: string;
      scope_team: string;
      accept_invite: string;
      accept_invite_hint: string;
      complete_sessions: string;
      complete_sessions_one: string;
      complete_sessions_hint: string;
      needs_plan: string;
      needs_plan_hint: string;
      needs_plan_access: string;
      needs_plan_access_hint: string;
    };
    /**
     * QUÉ HA HECHO cada persona del equipo (el registro del desplegable).
     *
     * `empty_*` NO puede ser un «sin actividad»: eso diría que esa persona no ha hecho
     * nada, y lo que pasa es otra cosa —las sesiones, las versiones del plan y las
     * métricas todavía no guardan quién las tocó—. Es un hueco de MODELO y el sitio
     * donde se nota es justo éste. Mismo criterio que `my_coaches.person_panel`.
     *
     * `empty_invited_*` es el OTRO vacío, y sí tiene productor: quien no ha aceptado la
     * invitación no ha podido hacer nada todavía, y eso se puede afirmar mirando su
     * `status`. Meterlo en el mismo cajón que la falta de registro sería excusar con un
     * hueco de backend algo que sí sabemos.
     */
    activity: {
      title: string;
      subtitle: string;
      error: string;
      /** "Se enseñan las {count} últimas. Hay más." */
      more: string;
      empty_title: string;
      /** Recibe {name}. */
      empty_body: string;
      empty_invited_title: string;
      /** Recibe {name}. */
      empty_invited_body: string;
      read_flag: string;
      /** Marca de la entrada que NO cuelga de la temporada que estás mirando. */
      scope_team: string;
      action_session_created: string;
      action_session_updated: string;
      action_session_deleted: string;
      action_plan_activated: string;
      action_metric_recorded: string;
      action_read: string;
      actor_siku: string;
      actor_system: string;
    };
    /** Etiqueta del disparador que cubre la tarjeta entera: "{name} · {work}". */
    toggle_aria: string;
    invite_modal: {
      title: string;
      subtitle: string;
      email_label: string;
      email_placeholder: string;
      role_label: string;
      sports_label: string;
      /** Rotulos de los DOS grupos del catalogo: deportes y especialidades. El
       *  catalogo los distingue con `type` y hasta ahora se listaban mezclados. */
      group_sports: string;
      group_specialties: string;
      permission_label: string;
      specialty_label: string;
      specialty_placeholder: string;
      cancel: string;
      submit: string;
      submitting: string;
      error_email: string;
      error_sports: string;
      error_submit: string;
    };
    permission_modal: {
      title: string;
      subtitle: string;
      hint_edit: string;
      hint_view: string;
      cancel: string;
      submit: string;
      submitting: string;
      error_submit: string;
    };
    remove_modal: {
      title: string;
      title_invite: string;
      message: string;
      message_invite: string;
      cancel: string;
      submit: string;
      submit_invite: string;
      submitting: string;
      error_submit: string;
    };
  };
  seasons: {
    // Cabecera del listado (board de coach, Figma 16111:8313).
    title: string;
    /** "{count} temporadas · {active} activas" — recibe los conteos vía interpolación. */
    count_summary: string;
    count_summary_no_active: string;
    search_placeholder: string;
    search_label: string;
    filter_all_athletes: string;
    filter_athlete_label: string;
    new_season: string;
    // Cabeceras de columna de la tabla.
    col_season: string;
    col_athlete: string;
    col_dates: string;
    col_duration: string;
    col_model: string;
    col_status: string;
    // Celdas.
    duration_weeks_suffix: string;
    no_athlete: string;
    row_actions_label: string;
    // Badge de estado por valor del enum PlanningStatus.
    status_activa: string;
    status_borrador: string;
    status_completada: string;
    status_archivada: string;
    // Modelo de periodización por valor del enum PeriodizationModel.
    model_3_1: string;
    model_4_1: string;
    model_atr: string;
    model_lineal: string;
    model_ondulante: string;
    // Menú contextual de fila (Figma 16121:8766).
    /** Solo se ofrece en filas en `borrador` — pone la temporada en `activa`. */
    action_activate: string;
    action_edit: string;
    action_duplicate: string;
    action_archive: string;
    action_export_pdf: string;
    action_privacy: string;
    action_delete: string;
    // Paginación + footer de la tabla.
    /** "Mostrando {shown} de {total} temporadas". */
    pagination_showing: string;
    page_prev: string;
    page_next: string;
    // Estado vacío (Figma 16148:8901).
    empty_title: string;
    empty_body: string;
    // Estado de búsqueda sin resultados.
    empty_search_title: string;
    empty_search_body: string;
    // Errores / feedback de acciones.
    load_error: string;
    action_error: string;
    // ── Modal "Nueva temporada" (alta mínima F2) ─────────────────────────────
    new_modal: {
      title: string;
      subtitle: string;
      name_label: string;
      name_placeholder: string;
      start_label: string;
      end_label: string;
      model_label: string;
      cancel: string;
      submit: string;
      submitting: string;
      groups_title: string;
      individual_title: string;
      search_placeholder: string;
      details_title: string;
      objective_label: string;
      target_date_label: string;
      // Validación.
      error_name_required: string;
      error_dates_order: string;
      error_submit: string;
      error_athlete_required: string;
      error_objective_date_required: string;
    };
    delete_modal: {
      title: string;
      cancel: string;
      submit: string;
      submitting: string;
      message_template: string;
      error_delete: string;
    };
    // Nombres de deporte (mapeo del enum Sport).
    sport_triathlon: string;
    sport_running: string;
    sport_cycling: string;
    sport_swimming: string;
    sport_strength: string;
    sport_trail: string;
    sport_yoga: string;
    sport_climbing: string;
    // ── DETALLE de temporada en lectura (F1c → Figma 17643-16863 board de coach) ──
    detail: {
      // Navegación.
      back_to_list: string;
      // Banda de contexto (inline KPIs + athlete).
      target_event_label: string;
      model_prefix: string;
      assigned_label: string;
      // KPIs inline de la cabecera.
      kpi_duration: string;
      kpi_volume: string;
      kpi_distance: string;
      kpi_peak_load: string;
      duration_unit: string;
      volume_unit: string;
      distance_unit: string;
      // SummaryBand (legacy, mantenida para retrocompat).
      summary_title: string;
      /** "{weeks} semanas · {event} · {date}" — subtítulo del resumen. */
      summary_subtitle: string;
      sport_distribution_title: string;
      // Línea temporal (Gantt coloreado, colapsable).
      timeline_title: string;
      timeline_expand: string;
      timeline_collapse: string;
      timeline_today: string;
      /** "S{n}" — etiqueta de semana actual en el Gantt. */
      timeline_week_label: string;
      timeline_empty: string;
      gantt_week: string;
      /** Etiqueta de fila de macrociclos en el Gantt. */
      timeline_row_macro: string;
      /** Etiqueta de fila de mesociclos en el Gantt. */
      timeline_row_meso: string;
      /** Etiqueta de fila de microciclos en el Gantt. */
      timeline_row_micro: string;
      /** Aria-label para el botón "semana anterior" en el calendario de microciclo. */
      micro_week_prev: string;
      /** Aria-label para el botón "semana siguiente" en el calendario de microciclo. */
      micro_week_next: string;
      // Árbol macro → meso → micro (editor de periodización colapsable).
      structure_title: string;
      col_macrocycles: string;
      col_macrocycles_athlete: string;
      col_mesocycles: string;
      col_mesocycles_athlete: string;
      col_microcycles: string;
      col_microcycles_athlete: string;
      /** "Sem {start}–{end}" — rango de semanas de un bloque. */
      week_range: string;
      micro_load: string;
      /** "{count} sesiones" — sesiones de un microciclo. */
      micro_sessions: string;
      /** "{minutes} min" — minutos totales de un microciclo. */
      micro_minutes: string;
      select_macro_hint: string;
      select_meso_hint: string;
      no_mesocycles: string;
      no_microcycles: string;
      // Gráfico de carga (con selector de métrica).
      load_title: string;
      load_metric_volume: string;
      load_metric_zone: string;
      load_metric_add: string;
      load_legend_ctl: string;
      load_legend_atl: string;
      load_legend_tsb: string;
      load_empty: string;
      // Gantt (legado) — usado en GanttCard si existe.
      gantt_title: string;
      gantt_row_macro: string;
      gantt_row_meso: string;
      gantt_row_micro: string;
      gantt_empty: string;
      // Vista semanal de microciclo (calendario LUN-DOM).
      microcycles_title: string;
      /** "{n} semanas" — nº de semanas del meso seleccionado. */
      microcycles_weeks: string;
      day_lun: string;
      day_mar: string;
      day_mie: string;
      day_jue: string;
      day_vie: string;
      day_sab: string;
      day_dom: string;
      /** "Semana {n}" */
      week_label: string;
      session_add: string;
      // Tabla de distribución por zona.
      zone_table_title: string;
      zone_col_type: string;
      zone_sigma: string;
      zone_pct: string;
      /** "Zona {n}" */
      zone_label: string;
      zone_total: string;
      // Estados.
      load_error: string;
      not_found: string;
      visibility_public: string;
      visibility_private: string;
      visibility_inherit: string;
      visibility_planification_label: string;
      visibility_toggle: string;
      visibility_loading: string;
      visibility_saving: string;
      visibility_success: string;
      visibility_error: string;
      visibility_activity_label: string;
      visibility_origin_activity: string;
      visibility_origin_planification: string;
      visibility_origin_season: string;
      visibility_origin_safe_default: string;
      visibility_safe_default: string;
      // ── F2: editor jerárquico ──────────────────────────────────────────────
      edit: string;
      cancel_edit: string;
      saving: string;
      add_macrocycle: string;
      add_mesocycle: string;
      add_microcycle: string;
      delete: string;
      delete_confirm: string;
      delete_confirm_yes: string;
      delete_confirm_no: string;
      // ── F3: labels de tipos (selects de los modales de edición) ───────────
      meso_type_prep_general: string;
      meso_type_prep_specific: string;
      meso_type_pre_competition: string;
      meso_type_competition: string;
      meso_type_transition: string;
      meso_type_recovery: string;
      micro_focus_volume: string;
      micro_focus_intensity: string;
      micro_focus_recovery: string;
      micro_focus_capacity: string;
      micro_focus_base: string;
      micro_focus_taper: string;
      // ── F3: modal editar macrociclo (Figma 16276:9948 / 16368:10554) ──────
      edit_macro: {
        title: string;
        name_label: string;
        start_label: string;
        end_label: string;
        color_label: string;
        objectives_label: string;
        target_event_label: string;
        target_date_label: string;
        cancel: string;
        submit: string;
        submitting: string;
        error_name_required: string;
        error_dates_order: string;
        error_submit: string;
      };
      // ── F3: modal editar mesociclo (Figma 16101:8277) ─────────────────────
      edit_meso: {
        title: string;
        name_label: string;
        type_label: string;
        start_label: string;
        end_label: string;
        focus_field_label: string;
        objectives_label: string;
        cancel: string;
        submit: string;
        submitting: string;
        error_name_required: string;
        error_dates_order: string;
        error_submit: string;
      };
      // ── F3: modal editar microciclo (Figma 16872:12020) ───────────────────
      edit_micro: {
        title: string;
        name_label: string;
        focus_label: string;
        start_label: string;
        end_label: string;
        target_load_label: string;
        notes_label: string;
        cancel: string;
        submit: string;
        submitting: string;
        error_name_required: string;
        error_dates_order: string;
        error_submit: string;
      };
    };
  };
};

const es: PlanningDict = {
  calendar: {
    title: 'Calendario',
    subtitle: 'Tus calendarios, agrupados por área: deportiva, profesional y alimentación.',
    selector_label: 'Calendario',
    selector_group_label: 'Calendarios',
    new_calendar: '+ Nuevo calendario',
    new_session: 'Nueva sesión',
    default_suffix: '· def.',
    sync_loading: 'Sincronizando con el contrato del calendario…',
    sync_error: 'No se pudo cargar el calendario. Inténtalo de nuevo.',
    empty_range: 'Este calendario no tiene eventos en el rango actual.',
    summary_title: 'Resumen',
    summary_loading: 'Cargando resumen…',
    stat_volume: 'Volumen',
    stat_time: 'Tiempo',
    stat_load: 'Carga',
    by_block: 'Por bloque',
    load_prefix: 'Carga',
    events_one: 'evento',
    events_other: 'eventos',
    hint_loading: 'Sincronizando con el contrato…',
    hint_error: 'Contrato calendar no disponible',
    hint_ok: 'Contrato calendar OK',
    no_calendar: 'Sin calendario',
    calendar_prev: 'Calendario anterior',
    calendar_next: 'Calendario siguiente',
    view_tabs_label: 'Vista del calendario',
    tab_schedule: 'Programación',
    tab_week: 'Semana',
    tab_month: 'Mes',
    session_one: 'sesión',
    session_other: 'sesiones',
    load_alta: 'alta',
    load_media: 'media',
    load_baja: 'baja',
    day_loading: 'Cargando el detalle del día…',
    day_empty: 'Selecciona un día para ver su detalle.',
    day_hide: 'Ocultar',
    rest: 'Descanso',
    day_sessions: 'Sesiones',
    day_no_sessions: 'Sin sesiones este día.',
    day_zones: 'Tiempo en zonas',
    drop_here: 'Soltar',
    week_prev: 'Semana anterior',
    week_next: 'Semana siguiente',
    month_prev: 'Mes anterior',
    month_next: 'Mes siguiente',
    add_activity: 'Añadir actividad',
    no_next_session: 'Sin sesiones',
    no_next_session_hint: 'Añade una actividad a la semana',
    week_load: 'CARGA SEMANAL',
    week_completed: 'COMPLETADAS',
    discard_hint: 'Suelta para tirar',
    discard_title: '¿Quieres tirar esta sesión?',
    discard_body: 'Saldrá de la semana. Puedes volver a añadirla desde la biblioteca.',
    discard_dont_ask: 'No volver a mostrar esta ventana',
    discard_cancel: 'No',
    discard_confirm: 'Sí, tirar',
    day_form: 'Estado de forma',
    form_fitness: 'Forma',
    form_fatigue: 'Fatiga',
    form_freshness: 'Frescura',
    table_zone: 'Zona',
    table_time: 'Tiempo',
    table_distance: 'Distancia',
    visibility_public: 'Pública',
    visibility_private: 'Privada',
    visibility_inherit: 'Heredar',
    visibility_loading: 'Cargando visibilidad…',
    visibility_saving: 'Guardando…',
    visibility_error: 'No se pudo guardar la visibilidad.',
    visibility_activity_label: 'Visibilidad de la actividad',
    visibility_origin_activity: 'Actividad',
    visibility_origin_planification: 'Planificación',
    visibility_origin_season: 'Temporada',
    visibility_origin_safe_default: 'Contexto incompleto',
    visibility_safe_default: 'Privacidad segura: no se puede publicar.',
  },
  activities: {
    back_to_calendar: 'Volver al calendario',
    title: 'Catálogo de actividades',
    subtitle_schedule: 'Selecciona una actividad para programar.',
    subtitle_overview:
      'Programa cualquier disciplina, sesión profesional, recuperación o pauta nutricional.',
    search_placeholder: 'Buscar actividad, deporte…',
    clear_search: 'Limpiar búsqueda',
    filter_by_category: 'Filtrar por categoría',
    tab_all: 'Todas',
    empty_title: 'Sin resultados',
    empty_body: 'No encontramos actividades que coincidan con tu búsqueda.',
    reset_filters: 'Restablecer filtros',
    activity_one: 'actividad',
    activity_other: 'actividades',
    hint_loading: 'Sincronizando con el contrato…',
    hint_error: 'Contrato catalog no disponible',
    hint_ok: 'Contrato catalog OK',
  },
  library: {
    eyebrow: 'Planning',
    title: 'Biblioteca',
    subtitle: 'Tus recursos reutilizables y los de tu equipo',
    search_placeholder: 'Buscar por nombre o etiqueta…',
    search_label: 'Buscar en la biblioteca',
    error: 'No se pudo cargar la biblioteca. Reintenta en unos segundos.',
    empty_search: 'No hay elementos que coincidan con tu búsqueda.',
    empty: 'Tu biblioteca está vacía por ahora.',
    open: 'Abrir',
    min_suffix: 'min',
    kind_activity: 'Actividad',
    kind_session: 'Sesión',
    kind_workout: 'Workout',
    kind_plan: 'Plan',
    tab_activities: 'Actividades',
    tab_sessions: 'Sesiones',
    tab_plans: 'Planes',
    filter_all: 'Todos',
    generate_with_siku: 'Generar con SIKU',
    new_session: 'Nueva sesión',
    edit: 'Editar',
    use_session: 'Usar sesión',
    summary_title: 'Resumen de la sesión',
    zone_time: 'Intensidad · tiempo en zona',
    by_sport: 'Reparto por deporte',
    actions: 'Acciones',
    action_schedule: 'Programar en calendario',
    action_assign: 'Asignar a atleta',
    action_duplicate: 'Duplicar',
    action_share: 'Compartir',
    total_activities: 'Actividades',
    total_duration: 'Duración',
    total_load: 'Carga',
    total_transitions: 'Transiciones',
    total_shape: 'Tipo',
    transition: 'Transición',
    scope_own: 'Mía',
    scope_team: 'Equipo',
    multisport: 'Multideporte',
    session_total: 'Total sesión',
    m_distance: 'Distancia',
    m_duration: 'Duración',
    m_pace: 'Ritmo',
    m_hr: 'FC',
    m_tss: '%Carga',
    m_series: 'Series',
    m_rest: 'Desc',
    m_rpe: 'RPE',
    work_expand: 'Ver el detalle del bloque',
    work_collapse: 'Contraer el bloque',
  },
  my_coaches: {
    eyebrow: 'Planning',
    title: 'Mis Coaches',
    subtitle: 'Coaches activos, invitaciones pendientes y relaciones pasadas.',
    invite: 'Invitar',
    error: 'No se pudieron cargar tus coaches. Reintenta en unos segundos.',
    empty: 'Aún no tienes coaches en esta temporada. Invita al primero.',
    no_disciplines: 'Sin disciplinas',
    retry: 'Reintentar',
    summary_active: '{count} activos',
    summary_pending: '{count} pendientes',
    summary_past: '{count} anteriores',
    summary_active_one: '{count} activo',
    summary_pending_one: '{count} pendiente',
    summary_past_one: '{count} anterior',
    panel_direction: 'Quién te entrena a ti, y qué ve de ti.',
    count_active: 'activo',
    count_active_plural: 'activos',
    count_pending_label: 'pendiente',
    count_pending_label_plural: 'pendientes',
    count_past: 'anterior',
    count_past_plural: 'anteriores',
    section_requests: 'Pendiente de mí',
    section_active: 'Coaches activos',
    section_invited: 'Invitaciones enviadas',
    section_past: 'Relaciones anteriores',
    scope_all: 'Todo mi entrenamiento',
    scope_all_hint: 'Te ven en todas tus temporadas, ahora y las que vengan.',
    scope_season_hint: 'Sólo esta temporada · {count} sesiones planificadas entre todos',
    scope_undeclared: 'Sin ámbito declarado',
    scope_undeclared_hint: 'Relaciones antiguas: te ven todo porque nadie dijo hasta dónde.',
    scope_past: 'Ya no trabajan conmigo',
    vs_team: 'Quién te entrena y qué ve de ti. Para ver a quién entrenas tú, ve a Teams.',
    request_wants: 'quiere entrenarte',
    request_athletes: 'Entrena a {count} atletas',
    request_athletes_one: 'Entrena a {count} atleta',
    request_mutuals: '{count} en común',
    request_accept: 'Aceptar',
    request_reject: 'Rechazar',
    access_title: 'Ve de ti',
    access_none: 'Ya no ve nada tuyo',
    access_plan: 'Plan',
    access_activities: 'Actividades',
    access_metrics: 'Métricas',
    access_health: 'Salud',
    since: 'Desde {date}',
    span: '{span} contigo',
    sessions_planned: '{count} sesiones planificadas',
    sessions_planned_one: '{count} sesión planificada',
    last_activity: 'Tocó tu plan {when}',
    never_active: 'Aún no ha tocado tu plan',
    invited_on: 'Enviada el {date}',
    expires_in: 'Caduca en {days} d',
    expires_today: 'Caduca hoy',
    expired: 'Caducada',
    ended_on: 'Terminó en {date}',
    action_message: 'Mensaje',
    action_access: 'Permisos',
    action_end: 'Finalizar',
    action_resend: 'Reenviar',
    action_cancel: 'Cancelar',
    action_reinvite: 'Volver a invitar',
    tabs_label: 'Vistas de Personal',
    tab_people: 'Mi gente',
    tab_matrix: 'Quién ve qué',
    matrix: {
      title: 'Qué ve cada uno de ti',
      subtitle:
        'Agrupado por lo que alcanza. Una fila por persona y ámbito; pulsa una casilla para retirar ese permiso.',
      col_person: 'Persona',
      health_flag: 'Categoría especial (RGPD art. 9)',
      health_none: 'Nadie ve tu salud',
      health_some: '{count} personas ven tu salud',
      health_some_one: '{count} persona ve tu salud',
      health_pending: '{count} más la verán si aceptan',
      yes: 'Sí',
      no: 'No',
      pending: 'Al aceptar',
      row_pending: 'Invitación pendiente: aún no ve nada',
      cell_revoke: 'Retirar «{scope}» a {name} en {scopeName}',
      empty: 'Nadie tiene hoy una relación viva contigo: nadie ve nada tuyo.',
      section_all: 'Todo tu entrenamiento',
      section_all_hint: 'Todas tus temporadas, las de ahora y las que vengan',
      section_season_hint: 'Sólo esta temporada',
      health_where: '{name} ({scopeName})',
      section_none: 'Sin acceso a nada',
      section_none_hint: 'La relación existe, pero hoy no ven nada tuyo',
    },
    person_panel: {
      aria: 'Ficha de la persona',
      close: 'Cerrar',
      open: 'Ver ficha',
      open_aria: 'Abrir la ficha de {name}',
      who_title: 'Quién es',
      no_kind: 'Sin papel declarado',
      scope_title: 'Sobre qué temporadas',
      scope_season_hint: 'Sólo esa temporada. Las demás no las ve.',
      activity_title: 'Qué ha hecho',
      activity_subtitle:
        'Lo que ha tocado y lo que ha mirado de ti, de lo más reciente a lo más antiguo. Una lectura no cambió nada tuyo: lo consultó.',
      activity_error: 'No se pudo cargar lo que ha hecho. Reintenta en unos segundos.',
      activity_more: 'Se enseñan las {count} últimas. Hay más.',
      activity_empty_title: 'Aquí no falta actividad: falta el registro',
      activity_empty_body:
        'Las sesiones, las versiones del plan y las métricas todavía no guardan quién las tocó, así que no hay de dónde contarlo. No significa que {name} no haya hecho nada.',
      read_flag: 'Lectura',
      action_session_created: 'Programó',
      action_session_updated: 'Cambió',
      action_session_deleted: 'Borró',
      action_plan_activated: 'Activó',
      action_metric_recorded: 'Anotó',
      action_read: 'Miró',
      actor_siku: 'Lo hizo el asistente, no esta persona',
      actor_system: 'Lo hizo el sistema, no esta persona',
    },
    invite_modal: {
      title: 'Invitar a un coach',
      subtitle: 'Le llegará un correo. Podrás retirarle el acceso cuando quieras.',
      email_label: 'Correo del coach',
      email_placeholder: 'nombre@ejemplo.com',
      kind_label: 'Qué es esta persona',
      kind_options: {
        head_coach: 'Entrenador principal',
        assistant_coach: 'Entrenador asistente',
        strength_coach: 'Preparador de fuerza',
        physio: 'Fisioterapeuta',
        nutritionist: 'Nutricionista',
        psychologist: 'Psicólogo/a',
        physician: 'Médico/a',
        other: 'Otro',
      },
      kind_no_sports_hint: 'No entrena disciplinas, así que no hace falta elegir ninguna.',
      sports_label: 'Qué quieres que te entrene',
      group_sports: 'Deportes',
      group_specialties: 'Especialidades',
      target_label: 'A qué le invitas',
      target_coaching: 'Todo mi entrenamiento',
      target_coaching_hint: 'Tus temporadas de ahora y las que vengan.',
      target_season: 'Una temporada',
      target_season_hint: 'Sólo la que elijas. El resto no las ve.',
      season_label: 'Temporada',
      season_none: 'Todavía no tienes ninguna temporada: te entrenará en todas las que crees.',
      error_season: 'Elige a qué temporada le invitas.',
      access_label: 'Qué podrá ver de ti',
      landing_hint_coaching:
        'Al aceptar entrará en tu equipo técnico con estos permisos, sobre todas tus temporadas.',
      landing_hint_season:
        'Al aceptar entrará en esa temporada con estos permisos. No verá las demás.',
      message_label: 'Mensaje (opcional)',
      message_placeholder: 'Cuéntale en qué estás y qué buscas.',
      cancel: 'Cancelar',
      submit: 'Enviar invitación',
      submitting: 'Enviando…',
      error_email: 'Escribe un correo válido.',
      error_sports: 'Elige al menos una disciplina.',
      error_submit: 'No se pudo enviar la invitación. Inténtalo de nuevo.',
    },
    access_modal: {
      title: 'Qué ve {name} de ti',
      subtitle: 'Al retirar un permiso deja de verlo al instante.',
      hint_plan: 'Ve y edita las sesiones que te programa.',
      hint_activities: 'Ve tus entrenamientos completados y cómo los ejecutaste.',
      hint_metrics: 'Ve tus umbrales y curvas de rendimiento.',
      hint_health: 'Ve tu peso, tu sueño, tu fatiga y tus lesiones.',
      scope_label: 'Alcanza',
      scope_all_hint: 'todas tus temporadas',
      scope_season_hint: 'sólo esta temporada',
      cancel: 'Cancelar',
      submit: 'Guardar permisos',
      submitting: 'Guardando…',
      error_submit: 'No se pudieron guardar los permisos.',
    },
    add_grant_modal: {
      title: 'Dar acceso a {name}',
      subtitle: 'Elige a qué le dejas entrar y qué verá dentro. Sólo ahí, no en el resto.',
      scope_label: 'A qué le das acceso',
      access_label: 'Qué verá ahí',
      season_hint: 'Sólo esta temporada y su calendario',
      nothing_left: 'Ya tiene acceso a todo lo que puedes darle.',
      pick_one: 'Elige al menos una cosa: un acceso sin permisos no deja ver nada.',
      cancel: 'Cancelar',
      submit: 'Dar acceso',
      submitting: 'Dando acceso…',
      error_submit: 'No se pudo dar el acceso. Puede que ya lo tuviera.',
      open: 'Dar acceso a otra temporada',
      remove: 'Quitar',
      remove_aria: 'Quitar el acceso de {name} a {scopeName}',
    },
    end_modal: {
      title: 'Finalizar la relación',
      message:
        '{name} dejará de ver tus datos y de programarte sesiones. Las que ya te dejó planificadas se mantienen.',
      message_invite:
        'La invitación a {name} se cancelará. Puedes volver a invitarle cuando quieras.',
      cancel: 'Cancelar',
      submit: 'Finalizar relación',
      submit_invite: 'Cancelar invitación',
      submitting: 'Un momento…',
      error_submit: 'No se pudo completar la acción. Inténtalo de nuevo.',
    },
    rel_active: 'Activo',
    rel_invited: 'Invitado',
    rel_past: 'Pasado',
  },
  my_team: {
    eyebrow: 'Planning',
    title_default: 'Mi Equipo',
    subtitle: 'Quién trabaja en esta temporada: atletas, coaches asistentes y staff.',
    invite: 'Invitar',
    error: 'No se pudo cargar el equipo. Reintenta en unos segundos.',
    empty: 'El equipo aún no tiene miembros. Invita al primero.',
    retry: 'Reintentar',
    role_athlete: 'Atleta',
    role_assistant_coach: 'Coach asistente',
    role_staff: 'Staff',
    status_active: 'Activo',
    status_invited: 'Invitado',
    summary_athletes: '{count} atletas',
    summary_athletes_one: '{count} atleta',
    summary_technical: '{count} en el cuerpo técnico',
    summary_pending: '{count} invitaciones pendientes',
    summary_pending_one: '{count} invitación pendiente',
    panel_direction: 'A quién entrenas tú.',
    count_athlete: 'atleta',
    count_athlete_plural: 'atletas',
    count_technical_label: 'en el cuerpo técnico',
    count_pending_label: 'invitación pendiente',
    count_pending_label_plural: 'invitaciones pendientes',
    section_athletes: 'Atletas',
    section_assistants: 'Coaches asistentes',
    section_staff: 'Staff',
    section_pending: 'Invitaciones pendientes',
    compliance_label: 'Cumplimiento · 4 semanas',
    compliance_value: '{done}/{planned} sesiones',
    compliance_none: 'Sin sesiones asignadas',
    last_activity: 'Última actividad {when}',
    never_active: 'Sin actividad todavía',
    next_session: 'Próxima · {title}',
    no_next_session: 'Sin próxima sesión',
    permission_edit: 'Edita el plan',
    permission_view: 'Sólo lectura',
    covers: 'Cubre {count} atletas',
    covers_one: 'Cubre {count} atleta',
    covers_all: 'Cubre todo el equipo',
    joined: 'En el equipo desde {date}',
    invited_on: 'Enviada el {date}',
    scope_team: 'A todo el equipo',
    resend_ok: 'Invitación reenviada. La caducidad vuelve a contar desde hoy.',
    resend_error: 'No se ha podido reenviar. Vuelve a intentarlo.',
    expires_in: 'Caduca en {days} d',
    expires_today: 'Caduca hoy',
    expired: 'Caducada',
    action_message: 'Mensaje',
    action_calendar: 'Ver calendario',
    action_permissions: 'Permisos',
    action_remove: 'Quitar',
    action_resend: 'Reenviar',
    action_cancel: 'Cancelar',
    work: {
      title: 'Lo que le toca en {season}',
      title_no_season: 'Lo que le toca ahora',
      none: 'Nada pendiente por aquí.',
      pending: '{count} pendientes',
      pending_one: '{count} pendiente',
      up_to_date: 'Al día',
      section_pending: '{count} con trabajo pendiente',
      section_pending_one: '{count} con trabajo pendiente',
      scope_team: 'Todo el equipo',
      accept_invite: 'Aceptar la invitación',
      accept_invite_hint: 'Hasta que no entre no ve el plan ni se le puede programar nada.',
      complete_sessions: '{count} sesiones del plan sin completar',
      complete_sessions_one: '{count} sesión del plan sin completar',
      complete_sessions_hint: 'Ya pasaron y siguen sin marcar.',
      needs_plan: 'Sin nada programado por delante',
      needs_plan_hint: 'Está en la temporada y no tiene ninguna sesión futura.',
      needs_plan_access: 'Sólo puede leer el plan',
      needs_plan_access_hint: 'Para programar sesiones necesita permiso de edición.',
    },
    activity: {
      title: 'Qué ha hecho',
      subtitle:
        'Lo que ha tocado y lo que ha mirado, de lo más reciente a lo más antiguo. Una lectura no cambió nada: lo consultó.',
      error: 'No se pudo cargar lo que ha hecho. Reintenta en unos segundos.',
      more: 'Se enseñan las {count} últimas. Hay más.',
      empty_title: 'Aquí no falta actividad: falta el registro',
      empty_body:
        'Las sesiones, las versiones del plan y las métricas todavía no guardan quién las tocó, así que no hay de dónde contarlo. No significa que {name} no haya hecho nada.',
      empty_invited_title: 'Todavía no ha entrado',
      empty_invited_body:
        '{name} no ha aceptado la invitación, así que aún no ha podido tocar nada del equipo.',
      read_flag: 'Lectura',
      scope_team: 'Fuera de esta temporada',
      action_session_created: 'Programó',
      action_session_updated: 'Cambió',
      action_session_deleted: 'Borró',
      action_plan_activated: 'Activó',
      action_metric_recorded: 'Anotó',
      action_read: 'Miró',
      actor_siku: 'Lo hizo el asistente, no esta persona',
      actor_system: 'Lo hizo el sistema, no esta persona',
    },
    toggle_aria: '{name} · {work}',
    invite_modal: {
      title: 'Invitar al equipo',
      subtitle: 'Le llegará un correo con el acceso al equipo de esta temporada.',
      email_label: 'Correo',
      email_placeholder: 'nombre@ejemplo.com',
      role_label: 'Entra como',
      sports_label: 'Qué cubre esta persona',
      group_sports: 'Deportes',
      group_specialties: 'Especialidades',
      permission_label: 'Qué podrá hacer con el plan',
      specialty_label: 'Función',
      specialty_placeholder: 'Fisioterapeuta, nutricionista…',
      cancel: 'Cancelar',
      submit: 'Enviar invitación',
      submitting: 'Enviando…',
      error_email: 'Escribe un correo válido.',
      error_sports: 'Elige al menos un deporte.',
      error_submit: 'No se pudo enviar la invitación. Inténtalo de nuevo.',
    },
    permission_modal: {
      title: 'Permisos de {name}',
      subtitle: 'Qué puede hacer con el plan de la temporada.',
      hint_edit: 'Crea, edita y reordena sesiones del plan.',
      hint_view: 'Ve el plan y las actividades, pero no puede cambiarlos.',
      cancel: 'Cancelar',
      submit: 'Guardar permisos',
      submitting: 'Guardando…',
      error_submit: 'No se pudieron guardar los permisos.',
    },
    remove_modal: {
      title: 'Quitar del equipo',
      title_invite: 'Cancelar invitación',
      message:
        '{name} dejará de ver el plan de esta temporada. Su historial de actividades se conserva.',
      message_invite:
        'La invitación a {name} se cancelará. Puedes volver a enviarla cuando quieras.',
      cancel: 'Cancelar',
      submit: 'Quitar del equipo',
      submit_invite: 'Cancelar invitación',
      submitting: 'Un momento…',
      error_submit: 'No se pudo completar la acción. Inténtalo de nuevo.',
    },
  },
  seasons: {
    title: 'Temporadas',
    count_summary: '{count} temporadas · {active} activas',
    count_summary_no_active: '{count} temporadas',
    search_placeholder: 'Buscar temporada…',
    search_label: 'Buscar temporada',
    filter_all_athletes: 'Todos los atletas',
    filter_athlete_label: 'Filtrar por atleta',
    new_season: 'Nueva temporada',
    col_season: 'Temporada',
    col_athlete: 'Atleta',
    col_dates: 'Fechas',
    col_duration: 'Duración',
    col_model: 'Modelo',
    col_status: 'Estado',
    duration_weeks_suffix: 'sem',
    no_athlete: 'Sin asignar',
    row_actions_label: 'Acciones de la temporada',
    status_activa: 'Activa',
    status_borrador: 'Borrador',
    status_completada: 'Completada',
    status_archivada: 'Archivada',
    model_3_1: '3:1',
    model_4_1: '4:1',
    model_atr: 'Bloques ATR',
    model_lineal: 'Lineal',
    model_ondulante: 'Ondulante',
    action_activate: 'Activar temporada',
    action_edit: 'Editar temporada',
    action_duplicate: 'Duplicar',
    action_archive: 'Archivar',
    action_export_pdf: 'Exportar PDF',
    action_privacy: 'Privacidad y visibilidad',
    action_delete: 'Eliminar',
    pagination_showing: 'Mostrando {shown} de {total} temporadas',
    page_prev: 'Página anterior',
    page_next: 'Página siguiente',
    empty_title: 'Aún no hay temporadas',
    empty_body:
      'Crea la primera temporada para planificar el año de tus atletas: macrociclos, mesociclos y microciclos con su carga semanal.',
    empty_search_title: 'Sin resultados',
    empty_search_body: 'No encontramos temporadas que coincidan con tu búsqueda o filtro.',
    load_error: 'No se pudo cargar el listado de temporadas. Reintenta en unos segundos.',
    action_error: 'No se pudo completar la acción. Inténtalo de nuevo.',
    new_modal: {
      title: 'Nueva temporada',
      subtitle: 'Crea la cabecera de la temporada. Los ciclos se añaden después.',
      name_label: 'Nombre de la temporada',
      name_placeholder: 'Ej. Temporada 2026 · Maratón de Valencia',
      start_label: 'Fecha de inicio',
      end_label: 'Fecha de fin',
      model_label: 'Modelo de periodización',
      cancel: 'Cancelar',
      submit: 'Crear temporada',
      submitting: 'Creando…',
      groups_title: 'GRUPOS',
      individual_title: 'INDIVIDUAL',
      search_placeholder: 'Buscar atleta...',
      details_title: 'DETALLES',
      objective_label: 'Objetivo · Carrera A',
      target_date_label: 'Fecha objetivo',
      error_name_required: 'Indica un nombre para la temporada.',
      error_dates_order: 'La fecha de fin debe ser posterior a la de inicio.',
      error_submit: 'No se pudo crear la temporada. Inténtalo de nuevo.',
      error_athlete_required: 'Debes seleccionar un atleta o grupo.',
      error_objective_date_required: 'Debes indicar la fecha del objetivo principal.',
    },
    delete_modal: {
      title: '¿Eliminar temporada?',
      cancel: 'Cancelar',
      submit: 'Eliminar temporada',
      submitting: 'Eliminando…',
      message_template:
        'Se eliminará «{name}» con toda su planificación: {macrocycles} macrociclos, {mesocycles} mesociclos y {weeks} semanas. Esta acción no se puede deshacer.',
      error_delete: 'No se pudo eliminar la temporada. Inténtalo de nuevo.',
    },
    sport_triathlon: 'Triatlón',
    sport_running: 'Running',
    sport_cycling: 'Ciclismo',
    sport_swimming: 'Natación',
    sport_strength: 'Fuerza',
    sport_trail: 'Trail',
    sport_yoga: 'Yoga',
    sport_climbing: 'Escalada',
    detail: {
      back_to_list: 'Volver a temporadas',
      target_event_label: 'Objetivo',
      model_prefix: 'Modelo',
      assigned_label: 'Asignado',
      kpi_duration: 'Duración',
      kpi_volume: 'Volumen',
      kpi_distance: 'Distancia',
      kpi_peak_load: 'Carga pico',
      duration_unit: 'sem',
      volume_unit: 'h',
      distance_unit: 'km',
      summary_title: 'Resumen de temporada',
      summary_subtitle: '{weeks} semanas · {event} · {date}',
      sport_distribution_title: 'Distribución por deporte',
      timeline_title: 'Línea temporal',
      timeline_expand: 'Expandir',
      timeline_collapse: 'Colapsar',
      timeline_today: 'HOY',
      timeline_week_label: 'S{n}',
      timeline_empty: 'Sin ciclos que mostrar en esta temporada.',
      gantt_week: 'S{n}',
      timeline_row_macro: 'MACROCICLOS',
      timeline_row_meso: 'MESOCICLOS',
      timeline_row_micro: 'MICROCICLOS',
      micro_week_prev: 'Semana anterior',
      micro_week_next: 'Semana siguiente',
      structure_title: 'Editor de periodización',
      col_macrocycles: 'Macrociclos',
      col_macrocycles_athlete: 'Plan principal',
      col_mesocycles: 'Mesociclos',
      col_mesocycles_athlete: 'Fase de entrenamiento',
      col_microcycles: 'Microciclos',
      col_microcycles_athlete: 'Tu semana',
      week_range: '{start} sem · {startDate} – {endDate}',
      micro_load: '{load} Carga',
      micro_sessions: '{count} sesiones',
      micro_minutes: '{minutes} min',
      select_macro_hint: 'Selecciona un macrociclo para ver sus mesociclos.',
      select_meso_hint: 'Selecciona un mesociclo para ver sus microciclos.',
      no_mesocycles: 'Este macrociclo no tiene mesociclos.',
      no_microcycles: 'Este mesociclo no tiene microciclos.',
      load_title: 'CARGA · BLOQUE HASTA META',
      load_metric_volume: 'Volumen × Tiempo',
      load_metric_zone: 'Zona × Intensidad',
      load_metric_add: '+ Métrica',
      load_legend_ctl: 'Carga Crónica (forma)',
      load_legend_atl: 'Fatiga Aguda (fatiga)',
      load_legend_tsb: 'Readiness +18 en pico A',
      load_empty: 'No hay serie de carga para esta temporada.',
      gantt_title: 'Vista de bloques',
      gantt_row_macro: 'Macro',
      gantt_row_meso: 'Meso',
      gantt_row_micro: 'Micro',
      gantt_empty: 'Sin ciclos que mostrar en esta temporada.',
      microcycles_title: 'Microciclos',
      microcycles_weeks: '{n} semanas',
      day_lun: 'LUN',
      day_mar: 'MAR',
      day_mie: 'MIÉ',
      day_jue: 'JUE',
      day_vie: 'VIE',
      day_sab: 'SÁB',
      day_dom: 'DOM',
      week_label: 'Semana {n}',
      session_add: '+',
      zone_table_title: 'Distribución por zona',
      zone_col_type: 'Tipo micro',
      zone_sigma: 'Σ Zona',
      zone_pct: '%',
      zone_label: 'Zona {n}',
      zone_total: 'Total',
      load_error: 'No se pudo cargar la temporada. Reintenta en unos segundos.',
      not_found: 'No encontramos esta temporada.',
      visibility_public: 'Pública',
      visibility_private: 'Privada',
      visibility_inherit: 'Heredar',
      visibility_planification_label: 'Visibilidad de la planificación',
      visibility_toggle: 'Cambiar',
      visibility_loading: 'Cargando visibilidad…',
      visibility_saving: 'Guardando…',
      visibility_success: 'Visibilidad actualizada.',
      visibility_error: 'No se pudo guardar la visibilidad.',
      visibility_activity_label: 'Visibilidad de la actividad',
      visibility_origin_activity: 'Actividad',
      visibility_origin_planification: 'Planificación',
      visibility_origin_season: 'Temporada',
      visibility_origin_safe_default: 'Contexto incompleto',
      visibility_safe_default: 'Privacidad segura: no se puede publicar.',
      // F2: editor jerárquico
      edit: 'Editar',
      cancel_edit: 'Cancelar',
      saving: 'Guardando…',
      add_macrocycle: '+ Macrociclo',
      add_mesocycle: '+ Mesociclo',
      add_microcycle: '+ Microciclo',
      delete: 'Eliminar',
      delete_confirm: '¿Eliminar este ciclo?',
      delete_confirm_yes: 'Sí, eliminar',
      delete_confirm_no: 'Cancelar',
      // F3: labels de tipos
      meso_type_prep_general: 'Preparación General',
      meso_type_prep_specific: 'Preparación Específica',
      meso_type_pre_competition: 'Pre-competición',
      meso_type_competition: 'Competición',
      meso_type_transition: 'Transición',
      meso_type_recovery: 'Recuperación',
      micro_focus_volume: 'Volumen',
      micro_focus_intensity: 'Intensidad',
      micro_focus_recovery: 'Recuperación',
      micro_focus_capacity: 'Capacidad',
      micro_focus_base: 'Base',
      micro_focus_taper: 'Taper',
      // F3: modal editar macrociclo
      edit_macro: {
        title: 'Editar macrociclo',
        name_label: 'Nombre',
        start_label: 'Inicio',
        end_label: 'Fin',
        color_label: 'Color',
        objectives_label: 'Objetivos',
        target_event_label: 'Evento objetivo',
        target_date_label: 'Fecha del evento',
        cancel: 'Cancelar',
        submit: 'Guardar',
        submitting: 'Guardando…',
        error_name_required: 'Indica un nombre para el macrociclo.',
        error_dates_order: 'La fecha de fin debe ser posterior a la de inicio.',
        error_submit: 'No se pudo guardar el macrociclo. Inténtalo de nuevo.',
      },
      // F3: modal editar mesociclo
      edit_meso: {
        title: 'Editar mesociclo',
        name_label: 'Nombre',
        type_label: 'Tipo',
        start_label: 'Inicio',
        end_label: 'Fin',
        focus_field_label: 'Etiqueta de foco',
        objectives_label: 'Objetivos',
        cancel: 'Cancelar',
        submit: 'Guardar',
        submitting: 'Guardando…',
        error_name_required: 'Indica un nombre para el mesociclo.',
        error_dates_order: 'La fecha de fin debe ser posterior a la de inicio.',
        error_submit: 'No se pudo guardar el mesociclo. Inténtalo de nuevo.',
      },
      // F3: modal editar microciclo
      edit_micro: {
        title: 'Editar microciclo',
        name_label: 'Nombre',
        focus_label: 'Foco',
        start_label: 'Inicio',
        end_label: 'Fin',
        target_load_label: 'Carga objetivo',
        notes_label: 'Notas',
        cancel: 'Cancelar',
        submit: 'Guardar',
        submitting: 'Guardando…',
        error_name_required: 'Indica un nombre para el microciclo.',
        error_dates_order: 'La fecha de fin debe ser posterior a la de inicio.',
        error_submit: 'No se pudo guardar el microciclo. Inténtalo de nuevo.',
      },
    },
  },
};

// Fallback: en/ca/fr/de/it/pt replican `es` (alias) hasta la traducción real (TV-559).
// El alias en el objeto export es el patrón canónico que `npm run i18n:audit` reconoce
// como DEUDA de traducción (no como locale "real"). No se inventan traducciones.
export const PLANNING_DICTIONARIES: Record<Locale, PlanningDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
