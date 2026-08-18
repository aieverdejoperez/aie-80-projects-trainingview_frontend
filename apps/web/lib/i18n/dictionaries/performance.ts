// i18n diccionario PERFORMANCE — copy de la view de performance (R016) y del panel
// de zonas de intensidad (Figma 19742:38).
//
// Fallback honesto: en/ca/fr/de/it/pt = es hasta traducción real (TV-559). El
// i18n:audit los marca como deuda pendiente — no se inventan traducciones.
//
// Nota sobre las etiquetas de métrica (`zones_metric_*`): el AppApi NO expone hoy
// ningún catálogo de métricas para el producto (sports-catalog solo publica
// /metrics/volume), así que el nombre humano de 'hr' o 'load_factor' se resuelve
// aquí. Cuando el catálogo lo publique, estas claves se borran y el label viaja por
// el cable. Un código desconocido se muestra tal cual: no se inventa traducción.

import type { Locale } from '../locales';

export type PerformanceDict = {
  tabs_aria: string;
  dismiss_notice_aria: string;
  weekly_volume_aria: string;
  adherence_label: string;
  consistency_label: string;
  planned_label: string;
  completed_label: string;
  missed_label: string;
  verified_aria: string;
  manual_aria: string;
  intensity_profiles_aria: string;
  profile_default_badge: string;
  level_veteran_athlete: string;
  streak_days_unit: string;
  /** Cifras del hero de Logros: la racha y cuántas insignias llevas. */
  streak_label: string;
  streak_best: string;
  badges_label: string;
  badges_pending: string;
  // ── Panel de zonas (Figma 19742:38) ───────────────────────────────────────
  // Estados de carga y error
  zones_sport_profile_label: string;
  zones_loading: string;
  zones_empty: string;
  zones_no_sports: string;
  zones_load_error_title: string;
  zones_retry: string;
  // Cabecera y regla
  zones_panel_title: string;
  zones_rule_hint: string;
  // Barra de herramientas
  zones_table_title: string;
  zones_summary_zone: string;
  zones_summary_zones: string;
  zones_summary_subzone: string;
  zones_summary_subzones: string;
  zones_summary_metric: string;
  zones_summary_metrics: string;
  zones_summary_pending: string;
  zones_add_zone: string;
  // Banda de zona y filas
  zones_column_zone: string;
  zones_add_subzone: string;
  zones_collapse_zone: string;
  zones_expand_zone: string;
  zones_delete_row: string;
  zones_delete_zone_confirm: string;
  // Celda
  zones_edit_cell: string;
  zones_apply_cell: string;
  zones_cancel_cell: string;
  zones_lower_label: string;
  zones_upper_label: string;
  zones_open_boundary_hint: string;
  zones_number_invalid: string;
  // Pie
  zones_footer_hint: string;
  zones_save_all: string;
  zones_saving: string;
  zones_saved: string;
  zones_unsaved: string;
  zones_discard_all: string;
  zones_save_error: string;
  zones_structure_error: string;
  zones_overlap_warning: string;
  // Etiquetas de métrica (ver cabecera)
  zones_metric_load_factor: string;
  zones_metric_hr: string;
  zones_metric_power: string;
  zones_metric_speed: string;
  zones_metric_pace: string;
  zones_metric_pace_100m: string;
  zones_metric_cadence: string;
  zones_metric_rpe: string;
};

const es: PerformanceDict = {
  tabs_aria: 'Secciones de Performance',
  dismiss_notice_aria: 'Descartar aviso',
  weekly_volume_aria: 'Volumen semanal',
  adherence_label: 'Adherencia',
  consistency_label: 'Consistencia',
  planned_label: 'Planificadas',
  completed_label: 'Completadas',
  missed_label: 'Perdidas',
  verified_aria: 'Verificado',
  manual_aria: 'Manual',
  intensity_profiles_aria: 'Perfiles de intensidad',
  profile_default_badge: 'Defecto',
  level_veteran_athlete: '· Atleta veterano',
  streak_days_unit: 'días',
  streak_label: 'Racha',
  streak_best: 'Mejor',
  badges_label: 'Insignias',
  badges_pending: 'por conseguir',
  zones_sport_profile_label: 'Perfil deportivo',
  zones_loading: 'Cargando tus zonas…',
  zones_empty: 'Este deporte todavía no tiene zonas configuradas.',
  zones_no_sports: 'Aún no has añadido ningún deporte a tu perfil.',
  zones_load_error_title: 'No hemos podido cargar tus zonas',
  zones_retry: 'Reintentar',
  zones_panel_title: 'Configuración de zonas de intensidad',
  zones_rule_hint:
    'Edita la secuencia de zonas y los valores de cada métrica. Las letras (A, B, C…) se ponen solas al añadir subzonas: si una zona tiene una sola, se guarda sin letra.',
  zones_table_title: 'Tabla de zonas',
  zones_summary_zone: 'zona',
  zones_summary_zones: 'zonas',
  zones_summary_subzone: 'subzona',
  zones_summary_subzones: 'subzonas',
  zones_summary_metric: 'métrica',
  zones_summary_metrics: 'métricas',
  zones_summary_pending: 'sin guardar',
  zones_add_zone: 'Añadir zona',
  zones_column_zone: 'Zona',
  zones_add_subzone: 'Subzona',
  zones_collapse_zone: 'Plegar la zona',
  zones_expand_zone: 'Desplegar la zona',
  zones_delete_row: 'Eliminar',
  zones_delete_zone_confirm: 'Es la única subzona: se eliminará la zona entera.',
  zones_edit_cell: 'Editar rango',
  zones_apply_cell: 'Aplicar rango',
  zones_cancel_cell: 'Cancelar edición',
  zones_lower_label: 'Desde',
  zones_upper_label: 'Hasta',
  zones_open_boundary_hint: 'Déjalo vacío para dejar el límite abierto.',
  zones_number_invalid:
    'Los límites tienen que ser números. Deja el campo vacío para no poner límite.',
  zones_footer_hint: 'Los cambios se guardan al pulsar. Los avisos no bloquean el guardado.',
  zones_save_all: 'Guardar zonas',
  zones_saving: 'Guardando…',
  zones_saved: 'Guardado',
  zones_unsaved: 'Sin guardar',
  zones_discard_all: 'Descartar cambios',
  zones_save_error: 'No se han podido guardar las zonas.',
  zones_structure_error: 'No se ha podido cambiar la estructura de zonas.',
  zones_overlap_warning: 'Hay rangos que se solapan o van al revés. Puedes guardar igual.',
  zones_metric_load_factor: 'Factor de carga',
  zones_metric_hr: 'Frecuencia cardiaca',
  zones_metric_power: 'Potencia',
  zones_metric_speed: 'Velocidad',
  zones_metric_pace: 'Ritmo',
  zones_metric_pace_100m: 'Ritmo /100 m',
  zones_metric_cadence: 'Cadencia',
  zones_metric_rpe: 'RPE',
};

// Fallback honesto a `es` (deuda de traducción, ver cabecera + i18n:audit).
export const PERFORMANCE_DICTIONARIES: Record<Locale, PerformanceDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
