// i18n diccionario MONITORING — copy de las views de monitoring en vivo
// (indoor R019 · outdoor R018). Cubre las etiquetas de métrica que el gate
// view-authoring marca como hardcoded, más el sufijo de unidad de ritmo (`/km`,
// que el gate detecta como ruta literal). El resto migrará cuando el diseño refine
// las pantallas contra su contrato.
//
// Fallback honesto: en/ca/fr/de/it/pt = es hasta traducción real (TV-559). El
// i18n:audit los marca como deuda pendiente — no se inventan traducciones.

import type { Locale } from '../locales';

export type MonitoringDict = {
  metric_time: string;
  metric_distance: string;
  metric_heart_rate: string;
  metric_power: string;
  metric_cadence: string;
  metric_pace: string;
  metric_speed: string;
  unit_pace: string;
};

const es: MonitoringDict = {
  metric_time: 'Tiempo',
  metric_distance: 'Distancia',
  metric_heart_rate: 'Frecuencia cardíaca',
  metric_power: 'Potencia',
  metric_cadence: 'Cadencia',
  metric_pace: 'Ritmo',
  metric_speed: 'Velocidad',
  unit_pace: '/km',
};

// Fallback honesto a `es` (deuda de traducción, ver cabecera + i18n:audit).
export const MONITORING_DICTIONARIES: Record<Locale, MonitoringDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
