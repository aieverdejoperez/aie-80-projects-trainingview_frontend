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
  };
  my_coaches: {
    eyebrow: string;
    title: string;
    subtitle: string;
    invite: string;
    error: string;
    empty: string;
    no_disciplines: string;
    rel_active: string;
    rel_invited: string;
    rel_past: string;
  };
  my_team: {
    eyebrow: string;
    title_default: string;
    subtitle: string;
    invite: string;
    error: string;
    empty: string;
    role_athlete: string;
    role_assistant_coach: string;
    role_staff: string;
    status_active: string;
    status_invited: string;
  };
  seasons: {
    add_macrocycle: string;
    mode_label: string;
    mode_competitions: string;
    mode_training_only: string;
    sport_label: string;
    sport_placeholder: string;
    sport_triathlon: string;
    sport_running: string;
    sport_cycling: string;
    sport_swimming: string;
    sport_strength: string;
    sport_trail: string;
    sport_yoga: string;
    sport_climbing: string;
    date_range_label: string;
    date_start_title: string;
    date_end_title: string;
    date_start_prefix: string;
    clear: string;
    close: string;
    autosave_hint: string;
    configure: string;
    share: string;
    export: string;
    panel_roadmap: string;
    panel_chart: string;
    panel_editor: string;
    select_planning: string;
    plannings_available: string;
    rename_planning: string;
    rename: string;
    settings: string;
    hint_loading: string;
    hint_error: string;
    hint_ok: string;
    hint_none: string;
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
    subtitle: 'Actividades, sesiones, workouts y planes reutilizables. Búscalos y ábrelos.',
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
  },
  my_coaches: {
    eyebrow: 'Planning',
    title: 'Mis Coaches',
    subtitle: 'Coaches activos, invitaciones pendientes y relaciones pasadas.',
    invite: 'Invitar',
    error: 'No se pudieron cargar tus coaches. Reintenta en unos segundos.',
    empty: 'Aún no tienes coaches. Invita al primero.',
    no_disciplines: 'Sin disciplinas',
    rel_active: 'Activo',
    rel_invited: 'Invitado',
    rel_past: 'Pasado',
  },
  my_team: {
    eyebrow: 'Planning',
    title_default: 'Mi Equipo',
    subtitle: 'Roster del equipo: atletas, coaches asistentes y staff.',
    invite: 'Invitar',
    error: 'No se pudo cargar el equipo. Reintenta en unos segundos.',
    empty: 'El equipo aún no tiene miembros. Invita al primero.',
    role_athlete: 'Atleta',
    role_assistant_coach: 'Coach asistente',
    role_staff: 'Staff',
    status_active: 'Activo',
    status_invited: 'Invitado',
  },
  seasons: {
    add_macrocycle: 'Crear nuevo macrociclo',
    mode_label: 'Tipo de planning',
    mode_competitions: 'Competiciones y eventos',
    mode_training_only: 'Solo entrenamientos',
    sport_label: 'Deporte',
    sport_placeholder: 'Tipo de actividad',
    sport_triathlon: 'Triatlón',
    sport_running: 'Running',
    sport_cycling: 'Ciclismo',
    sport_swimming: 'Natación',
    sport_strength: 'Fuerza',
    sport_trail: 'Trail',
    sport_yoga: 'Yoga',
    sport_climbing: 'Escalada',
    date_range_label: 'Rango de fechas de la temporada',
    date_start_title: 'Fecha de inicio',
    date_end_title: 'Fecha final',
    date_start_prefix: 'Inicio:',
    clear: 'Limpiar',
    close: 'Cerrar',
    autosave_hint: 'Los cambios se guardan automáticamente en este dispositivo.',
    configure: 'Configurar',
    share: 'Compartir',
    export: 'Exportar',
    panel_roadmap: 'Línea temporal de la temporada',
    panel_chart: 'Gráfica Volumen / Tiempo',
    panel_editor: 'Editor de periodización',
    select_planning: 'Seleccionar planning',
    plannings_available: 'Plannings disponibles',
    rename_planning: 'Renombrar planning',
    rename: 'Renombrar',
    settings: 'Configuración',
    hint_loading: 'Sincronizando con el contrato…',
    hint_error: 'Contrato planning no disponible',
    hint_ok: 'Contrato planning OK',
    hint_none: 'Sin planning activo',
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
