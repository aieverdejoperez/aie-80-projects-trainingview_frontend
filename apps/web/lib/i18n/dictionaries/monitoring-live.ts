// i18n diccionario MONITORING · LIVE — copy del visor público de telemetría en vivo
// por PIN (`features/monitoring/live/components/live-view.tsx`). Pantalla pública sin
// login: un espectador abre /live/{pin} y ve la sesión en directo.
//
// ⚠️ Solo `es` lleva traducción real. Los otros 6 locales son copia exacta de `es`
// (fallback honesto, patrón TV-559): `i18n:audit` lo reportará como deuda de fallback,
// es esperado y aceptable. Estructura idéntica entre locales para que el typecheck
// detecte gaps.

import type { Locale } from '../locales';

export type MonitoringLiveDict = {
  brand_eyebrow: string;
  title: string;
  pin_label: string;
  status_no_signal: string;
  status_paused: string;
  status_live: string;
  error_title: string;
  error_body: string;
  notice_title: string;
  /** Usa el marcador {pin}, sustituido en la view por el PIN real. */
  notice_body: string;
  tile_power: string;
  tile_target: string;
  tile_heart_rate: string;
  tile_cadence: string;
  tile_smo2: string;
  tile_thb: string;
  tile_time: string;
  tile_interval: string;
  progress_label: string;
};

const es: MonitoringLiveDict = {
  brand_eyebrow: 'TrainingView · Live',
  title: 'Monitorización en vivo',
  pin_label: 'PIN',
  status_no_signal: 'Sin señal',
  status_paused: 'En pausa',
  status_live: 'En directo',
  error_title: 'No se pudo conectar',
  error_body: 'Hubo un problema al obtener la telemetría en vivo. Reintentando automáticamente…',
  notice_title: 'Sesión no encontrada o finalizada',
  notice_body:
    'No hay ninguna sesión activa para el PIN {pin}. Comprueba el PIN o espera a que se inicie la actividad desde la aplicación de escritorio.',
  tile_power: 'Potencia',
  tile_target: 'Objetivo',
  tile_heart_rate: 'Frecuencia cardíaca',
  tile_cadence: 'Cadencia',
  tile_smo2: 'SmO₂',
  tile_thb: 'THb',
  tile_time: 'Tiempo',
  tile_interval: 'Intervalo',
  progress_label: 'Progreso del intervalo',
};

// Fallback honesto: los 6 locales restantes reusan `es` hasta el pipeline de traducción.
export const MONITORING_LIVE_DICTIONARIES: Record<Locale, MonitoringLiveDict> = {
  es,
  en: es,
  ca: es,
  fr: es,
  de: es,
  it: es,
  pt: es,
};
