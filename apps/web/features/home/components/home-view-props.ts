// home-view-props.ts — contrato visual de la pantalla home (R007 dashboard).
//
// Archivo propio (no inline en el view) para que un re-export de Figma regenere
// `home-view.tsx` sin pisar el contrato (guard B10).

import type { HomeDashboardResponse } from '../api/contracts';

// Re-export de los tipos de widget para que `home-view.tsx` (capa visual) NO
// importe de api/ (guard B8). El view consume estos tipos vía este contrato.
export type {
  HomeAchievement,
  HomeDevice,
  HomeFeedPost,
  HomeMessage,
  HomeObjective,
  HomeStat,
  HomeTrainingLoad,
  HomeWeek,
} from '../api/contracts';

export interface HomeViewProps {
  /** Datos del dashboard (userName + stats + widgets). undefined mientras carga. */
  dashboard?: HomeDashboardResponse;
  /** Fetch del contrato GET home/dashboard en curso. */
  loading: boolean;
  /**
   * [F5] Click en la CTA del banner SIKU (señal 'accepted' del turno diario).
   * undefined cuando el banner es el fallback mockeado (sin turno real que votar).
   */
  onSikuApply?: () => void;
}
