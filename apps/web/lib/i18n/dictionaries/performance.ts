// i18n diccionario PERFORMANCE — copy de la view de performance (R016). Solo cubre
// las cadenas que el gate view-authoring marca como hardcoded (aria-labels de tabs,
// charts y badges, más etiquetas del widget de adherencia); el resto de la pantalla
// migrará cuando el diseño refine cada sección contra su contrato.
//
// Fallback honesto: en/ca/fr/de/it/pt = es hasta traducción real (TV-559). El
// i18n:audit los marca como deuda pendiente — no se inventan traducciones.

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
  intensity_zones_title: string;
  level_veteran_athlete: string;
  streak_days_unit: string;
  // ── Panel de zonas cableado al backend (GET/PUT users/me/sports/{id}/zones) ──
  zones_sport_profile_label: string;
  zones_loading: string;
  zones_empty: string;
  zones_no_sports: string;
  zones_load_error_title: string;
  zones_retry: string;
  zones_name_label: string;
  zones_color_label: string;
  zones_lower_label: string;
  zones_upper_label: string;
  zones_open_boundary_hint: string;
  zones_save: string;
  zones_saving: string;
  zones_saved: string;
  zones_discard: string;
  zones_unsaved: string;
  zones_name_required: string;
  zones_number_invalid: string;
  zones_source_user: string;
  zones_source_template: string;
  // ── Rediseño del panel de zonas (Figma 19742:38): tabla pivotada, edición
  //    inline por celda y guardado explícito al pie. ──────────────────────────
  zones_panel_title: string;
  zones_rule_hint: string;
  zones_table_title: string;
  zones_summary_zones: string;
  zones_summary_metrics: string;
  zones_summary_pending: string;
  zones_column_zone: string;
  zones_edit_cell: string;
  zones_apply_cell: string;
  zones_cancel_cell: string;
  zones_save_all: string;
  zones_discard_all: string;
  zones_footer_hint: string;
  zones_save_partial_error: string;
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
  intensity_zones_title: 'Zonas de intensidad',
  level_veteran_athlete: '· Atleta veterano',
  streak_days_unit: 'días',
  zones_sport_profile_label: 'Perfil deportivo',
  zones_loading: 'Cargando tus zonas…',
  zones_empty: 'Este deporte todavía no tiene zonas configuradas.',
  zones_no_sports: 'Aún no has añadido ningún deporte a tu perfil.',
  zones_load_error_title: 'No hemos podido cargar tus zonas',
  zones_retry: 'Reintentar',
  zones_name_label: 'Nombre',
  zones_color_label: 'Color',
  zones_lower_label: 'Desde',
  zones_upper_label: 'Hasta',
  zones_open_boundary_hint: 'Déjalo vacío para dejar el límite abierto.',
  zones_save: 'Guardar',
  zones_saving: 'Guardando…',
  zones_saved: 'Guardado',
  zones_discard: 'Descartar',
  zones_unsaved: 'Sin guardar',
  zones_name_required: 'El nombre de la zona no puede estar vacío.',
  zones_number_invalid:
    'Los límites tienen que ser números. Deja el campo vacío para no poner límite.',
  zones_source_user: 'Editada por ti',
  zones_source_template: 'Valor de plantilla',
  zones_panel_title: 'Configuración de zonas de intensidad',
  zones_rule_hint:
    'Pulsa cualquier celda para cambiar el rango de esa zona en esa métrica. Nada viaja al servidor hasta que guardas.',
  zones_table_title: 'Tabla de zonas',
  zones_summary_zones: 'zonas',
  zones_summary_metrics: 'métricas',
  zones_summary_pending: 'sin guardar',
  zones_column_zone: 'Zona',
  zones_edit_cell: 'Editar rango',
  zones_apply_cell: 'Aplicar rango',
  zones_cancel_cell: 'Cancelar edición',
  zones_save_all: 'Guardar zonas',
  zones_discard_all: 'Descartar cambios',
  zones_footer_hint: 'Los cambios se guardan al pulsar «Guardar zonas».',
  zones_save_partial_error: 'Algunas zonas no se han podido guardar. Revisa las marcadas.',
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
