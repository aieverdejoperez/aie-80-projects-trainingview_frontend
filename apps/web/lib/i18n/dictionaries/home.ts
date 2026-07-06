import type { Locale } from '@/lib/i18n/locales';

// Copy de la view del dashboard de inicio (home). Etiquetas de las tarjetas de
// carga de entrenamiento, resumen semanal y acción de mensaje.
export interface HomeDict {
  load_forma: string;
  load_fatiga: string;
  load_estado: string;
  week_sessions: string;
  week_time: string;
  week_load: string;
  msg_send_aria: string;
  /** Prefijo de la línea de señales del banner SIKU ("Basado en: TSB -13 …"). */
  siku_basis_prefix: string;
}

const es: HomeDict = {
  load_forma: 'Forma (CTL)',
  load_fatiga: 'Fatiga (ATL)',
  load_estado: 'Estado (TSB)',
  week_sessions: 'Sesiones',
  week_time: 'Tiempo',
  week_load: 'Carga TSS',
  msg_send_aria: 'Enviar mensaje',
  siku_basis_prefix: 'Basado en:',
};

// Fallback honesto: los 6 locales restantes apuntan a `es` (alias) hasta que el
// pipeline TV-559 inyecte las traducciones reales. No se traducen a máquina
// (decisión de Carles). `i18n:audit` los reporta como fallback pendiente.
export const HOME_DICTIONARIES: Record<Locale, HomeDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
