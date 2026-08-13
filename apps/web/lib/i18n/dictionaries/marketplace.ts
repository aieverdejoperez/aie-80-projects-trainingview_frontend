// i18n diccionario MARKETPLACE — copy de la view del marketplace (R042). Solo cubre
// las cadenas que el gate view-authoring marca como hardcoded; el resto migrará
// cuando el diseño refine la pantalla contra su contrato.
//
// Fallback honesto: en/ca/fr/de/it/pt = es hasta traducción real (TV-559). El
// i18n:audit los marca como deuda pendiente — no se inventan traducciones.

import type { Locale } from '../locales';

export type MarketplaceDict = {
  filter_aria: string;
  filter_all: string;
  catalog_error: string;
  catalog_empty: string;
};

const es: MarketplaceDict = {
  filter_aria: 'Filtrar por categoría',
  filter_all: 'Todas',
  catalog_error: 'No se pudo cargar el catálogo. Reintenta en unos segundos.',
  catalog_empty: 'No hay productos en esta categoría.',
};

// Fallback honesto a `es` (deuda de traducción, ver cabecera + i18n:audit).
export const MARKETPLACE_DICTIONARIES: Record<Locale, MarketplaceDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
