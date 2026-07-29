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
  reset_template_aria: string;
  zone_column: string;
  level_veteran_athlete: string;
  streak_days_unit: string;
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
  reset_template_aria: 'Resetear plantilla',
  zone_column: 'Zona',
  level_veteran_athlete: '· Atleta veterano',
  streak_days_unit: 'días',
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
