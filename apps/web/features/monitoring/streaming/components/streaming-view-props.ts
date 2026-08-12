// streaming-view-props.ts — contrato visual de la pantalla monitoring/streaming (R022).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { StreamingConfigResponse } from '../api/contracts/streaming-config.contract';

export interface StreamingViewProps {
  /** Configuración de streaming (available + provider/streamUrl opcionales). */
  config: StreamingConfigResponse | null;
  loading: boolean;
  error: boolean;
  /** true mientras se establece la conexión. */
  connecting: boolean;
  onConnect: () => void;
}
