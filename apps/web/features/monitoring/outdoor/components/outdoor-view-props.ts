// outdoor-view-props.ts — contrato visual de la pantalla monitoring/outdoor (R018).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { OutdoorLive } from '../api/contracts/outdoor-live.contract';

export interface OutdoorViewProps {
  /** Sesión outdoor en vivo, o null cuando no hay ninguna activa. */
  live: OutdoorLive | null;
  loading: boolean;
  error: boolean;
}
