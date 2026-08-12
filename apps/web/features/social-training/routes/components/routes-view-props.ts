// routes-view-props.ts — contrato visual de social-training/routes (R025).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { SharedRoute } from '../api/contracts/routes.contract';

export interface RoutesViewProps {
  routes: SharedRoute[];
  loading: boolean;
  error: boolean;
  /** id de la ruta con una acción save/unsave en curso (o null). */
  pendingId: string | null;
  onSave: (route: SharedRoute) => void;
  onUnsave: (route: SharedRoute) => void;
}
