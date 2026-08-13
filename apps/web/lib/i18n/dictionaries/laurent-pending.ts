import type { Locale } from '@/lib/i18n/locales';

// ⚠️ HOLDING DICT — copy de las views traídas en el merge de `laurent` que aún no
// tenía clave i18n. Se centraliza aquí para pasar el gate view-authoring sin
// inventar traducciones. TODO (TV-559): reubicar cada clave en el diccionario de
// su feature (auth/register, onboarding) y traducir los 6 locales no-es.
//
// Fallback honesto: en/ca/fr/de/it/pt apuntan a `es` (alias) hasta traducir.
export interface LaurentPendingDict {
  // auth — aria del logo (compartido por varias views de auth)
  nav_aria_home: string;
  // register-view — hero partido en spans
  register_hero_a: string;
  register_hero_b: string;
  // register-verify-view — hero partido en spans
  verify_a: string;
  verify_b: string;
  // onboarding
  pro_generating: string;
  pro_processing: string;
  sports_available: string;
  goals_title: string;
  goals_remove: string;
  goals_siku: string;
  goals_event_placeholder: string;
}

const es: LaurentPendingDict = {
  nav_aria_home: 'TrainingView, ir a inicio',
  register_hero_a: 'Únete',
  register_hero_b: 'equipo.',
  verify_a: 'Revisa',
  verify_b: 'tu email.',
  pro_generating: 'Generando',
  pro_processing: 'En proceso',
  sports_available: 'Deportes disponibles',
  goals_title: 'Objetivos',
  goals_remove: 'Quitar competición',
  goals_siku: 'SIKU:',
  goals_event_placeholder: 'Maratón Valencia 2026',
};

export const LAURENT_PENDING_DICTIONARIES: Record<Locale, LaurentPendingDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
