// gamification-view-props.ts — contrato visual de social-training/gamification (R027).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. Pantalla de LECTURA: sin handlers de mutación.

import type { GamificationSummaryResponse } from '../api/contracts/gamification.contract';

export interface GamificationViewProps {
  summary: GamificationSummaryResponse | null;
  loading: boolean;
  error: boolean;
}
