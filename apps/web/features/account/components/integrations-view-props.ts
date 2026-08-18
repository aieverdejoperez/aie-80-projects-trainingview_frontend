// integrations-view-props.ts — contrato visual de settings/integrations (R050).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { Integration } from '../api/contracts/integrations.contract';

export interface IntegrationsViewProps {
  integrations: Integration[];
  loading: boolean;
  error: boolean;
  /** provider con una acción connect/disconnect en curso (o null). */
  pendingProvider: string | null;
  onConnect: (integration: Integration) => void;
  onDisconnect: (integration: Integration) => void;
}
