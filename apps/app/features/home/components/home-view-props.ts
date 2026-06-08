// home-view-props.ts — contrato visual de la pantalla home (R007 dashboard).
//
// Archivo propio (no inline en el view) para que un re-export de Figma regenere
// `home-view.tsx` sin pisar el contrato (guard B10).

import type { HomeDashboardResponse } from '../api/contracts';

export interface HomeViewProps {
  /** Datos del dashboard (userName + stats + widgets). undefined mientras carga. */
  dashboard?: HomeDashboardResponse;
  /** Fetch del contrato GET home/dashboard en curso. */
  loading: boolean;
}
