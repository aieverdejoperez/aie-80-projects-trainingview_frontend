import type { Locale } from '../locales';

export type RelationshipsDict = {
  recipientLabel: string;
  selectUser: string;
  relationshipsLabel: string;
};

const es: RelationshipsDict = {
  recipientLabel: 'Usuario destinatario',
  selectUser: 'Selecciona un usuario',
  relationshipsLabel: 'Relaciones',
};

export const RELATIONSHIPS_DICTIONARIES: Record<Locale, RelationshipsDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
