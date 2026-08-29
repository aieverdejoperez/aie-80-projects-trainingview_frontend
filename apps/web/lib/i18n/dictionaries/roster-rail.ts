// i18n diccionario CARRIL DE ROSTER — el selector de atleta/grupo a la izquierda de
// Temporada, Calendario y Sesión.
//
// ⚠️ Solo `es` lleva traducción real. Los otros 6 locales son copia exacta de `es`
// (fallback honesto), igual que el resto de diccionarios: el pipeline TV-559 rellenará
// las traducciones reales más tarde. `i18n:audit` lo reporta como deuda esperada.

import type { RailDict } from '@/components/roster/roster-rail-props';
import type { Locale } from '../locales';

const es: RailDict = {
  rail_label: 'Tus atletas',
  rail_tab_individual: 'Individual',
  rail_tab_groups: 'Grupos',
  rail_members: 'miembros',
  rail_toggle_group: 'Ver miembros del grupo',
  rail_whole_group: 'Ver todo el grupo',
  rail_members_loading: 'Cargando miembros…',
  rail_members_none: 'Ningún miembro de este grupo es atleta tuyo.',
  rail_empty: 'Todavía no tienes atletas.',
  rail_empty_groups: 'Todavía no gestionas ningún grupo.',
};

export const ROSTER_RAIL_DICTIONARIES: Record<Locale, RailDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
