// i18n diccionario ASISTENTE DE SESIÓN — copy del paso 1 (elegir deporte) de
// `/season/[seasonSlug]/sessions/create/assistant`.
//
// Archivo propio y no un namespace dentro de `planning.ts` a propósito: ese diccionario
// lo están tocando en paralelo y ya costó una tanda de líneas duplicadas. Un fichero
// nuevo no colisiona con nadie.
//
// ⚠️ Solo `es` lleva traducción real. Los otros 6 locales son copia exacta de `es`
// (fallback honesto), igual que el resto de diccionarios: el pipeline TV-559 rellenará
// las traducciones reales más tarde. `i18n:audit` lo reporta como deuda esperada.

import type { Locale } from '../locales';

export type SessionAssistantDict = {
  question: string;
  search_placeholder: string;
  search_label: string;
  error_body: string;
  retry: string;
  /** Se completa en la vista con el término buscado entre comillas. */
  empty_no_match: string;
  back: string;
  skip: string;
  continue_: string;
};

const es: SessionAssistantDict = {
  question: '¿Qué deporte vas a entrenar?',
  search_placeholder: 'Buscar deporte…',
  search_label: 'Buscar deporte',
  error_body: 'No se pudo cargar el catálogo de deportes.',
  retry: 'Reintentar',
  empty_no_match: 'Ningún deporte coincide con',
  back: 'Atrás',
  skip: 'Saltar al editor',
  continue_: 'Continuar',
};

export const SESSION_ASSISTANT_DICTIONARIES: Record<Locale, SessionAssistantDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
