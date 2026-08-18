// i18n diccionario SIKU — modal de confirmación/diff del tool-bridge (SIKU_SPEC.md §9.4).
//
// NOTA (mismo patrón que planning.ts): los locales en/ca/fr/de/it/pt son por ahora COPIA
// del español (es) — fallback hasta traducción real (TV-559). No se inventan traducciones.

import type { Locale } from '../locales';

export type SikuDict = {
  apply_modal: {
    title: string;
    body_prefix: string;
    added_label: string;
    removed_label: string;
    modified_label: string;
    confirm: string;
    cancel: string;
  };
  info_modal: {
    confirm: string;
    cancel: string;
  };
};

const es: SikuDict = {
  apply_modal: {
    title: 'SIKU propone estos cambios',
    body_prefix: 'Revisa los cambios antes de aplicarlos a la sesión:',
    added_label: 'Añadidos',
    removed_label: 'Eliminados',
    modified_label: 'Modificados',
    confirm: 'Aplicar',
    cancel: 'Cancelar',
  },
  info_modal: {
    confirm: 'Confirmar',
    cancel: 'Cancelar',
  },
};

export const SIKU_DICTIONARIES: Record<Locale, SikuDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
