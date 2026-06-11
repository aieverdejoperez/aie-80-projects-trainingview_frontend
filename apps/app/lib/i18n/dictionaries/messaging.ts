// i18n diccionario MESSAGING — copy de la view de mensajería (R010). Solo cubre las
// cadenas que el gate view-authoring marca como hardcoded (aria-labels de spinner e
// input); el resto migrará cuando el diseño refine la pantalla contra su contrato.
//
// Fallback honesto: en/ca/fr/de/it/pt = es hasta traducción real (TV-559). El
// i18n:audit los marca como deuda pendiente — no se inventan traducciones.

import type { Locale } from '../locales';

export type MessagingDict = {
  loading_aria: string;
  message_aria: string;
};

const es: MessagingDict = {
  loading_aria: 'Cargando mensajes',
  message_aria: 'Mensaje',
};

// Fallback honesto a `es` (deuda de traducción, ver cabecera + i18n:audit).
export const MESSAGING_DICTIONARIES: Record<Locale, MessagingDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
