// indoor-view-props.ts — contrato visual de la pantalla monitoring/indoor (R019).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { IndoorLive } from '../api/contracts/indoor-live.contract';

export interface IndoorViewProps {
  /** Sesión indoor en vivo, o null cuando no hay ninguna activa. */
  live: IndoorLive | null;
  loading: boolean;
  error: boolean;
}
