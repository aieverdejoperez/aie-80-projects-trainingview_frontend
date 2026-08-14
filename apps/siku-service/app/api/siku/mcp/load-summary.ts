// Resumen de carga para el tool MCP `siku_athlete_load_summary` (SIKU_SPEC.md §13.3).
// PURO: transforma el snapshot de athlete_load (la MISMA fuente que /daily y el tool
// athlete.get_load de S1/S4 — sin pedir nada a Pedro) en un resumen con una banda de
// interpretación del TSB.
//
// ⚠️ La banda de TSB es una heurística de ingeniería (umbrales estándar de forma/fatiga),
// NO la metodología firmada de Carles (B2/B3 de SIKU_PRODUCT_SPEC.md). Cuando esa exista,
// esta interpretación se alinea con ella.

import type { AthleteLoad } from '@tv/siku/schemas';

export interface LoadSummaryUnavailable {
  available: false;
  message: string;
}

export interface LoadSummaryAvailable {
  available: true;
  ctl: number | null;
  atl: number | null;
  tsb: number | null;
  ramp_rate: number | null;
  sessions_7d: number | null;
  tss_7d: number | null;
  last_session: AthleteLoad['last_session'];
  /** Banda cualitativa del TSB (heurística — ver cabecera). */
  form_state: 'fresco' | 'equilibrado' | 'fatigado' | 'muy_fatigado' | 'desconocido';
  interpretation: string;
}

export type LoadSummary = LoadSummaryUnavailable | LoadSummaryAvailable;

function formStateFromTsb(tsb: number | null): {
  state: LoadSummaryAvailable['form_state'];
  text: string;
} {
  if (tsb === null) {
    return {
      state: 'desconocido',
      text: 'Sin TSB disponible: no se puede valorar la forma.',
    };
  }
  if (tsb > 5) {
    return {
      state: 'fresco',
      text: 'Forma fresca (TSB positivo): buen momento para calidad o competición.',
    };
  }
  if (tsb >= -10) {
    return {
      state: 'equilibrado',
      text: 'Carga equilibrada (TSB neutro): entrenamiento sostenible.',
    };
  }
  if (tsb >= -30) {
    return {
      state: 'fatigado',
      text: 'Fatiga acumulada (TSB negativo): vigila la recuperación.',
    };
  }
  return {
    state: 'muy_fatigado',
    text: 'Fatiga alta (TSB muy negativo): prioriza descanso o sesión regenerativa.',
  };
}

export function buildLoadSummary(load: AthleteLoad | null): LoadSummary {
  if (!load) {
    return {
      available: false,
      message: 'Sin datos de carga recientes para este usuario.',
    };
  }
  const { state, text } = formStateFromTsb(load.tsb);
  return {
    available: true,
    ctl: load.ctl,
    atl: load.atl,
    tsb: load.tsb,
    ramp_rate: load.ramp_rate,
    sessions_7d: load.sessions_7d,
    tss_7d: load.tss_7d,
    last_session: load.last_session,
    form_state: state,
    interpretation: text,
  };
}
