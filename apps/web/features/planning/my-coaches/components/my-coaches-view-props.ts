// my-coaches-view-props.ts — contrato visual de la pantalla planning/my-coaches
// (R014). Archivo propio (guard B10) para que un re-export de diseño regenere el
// view sin pisar el contrato. Sólo tipos del contrato (B8): el view no toca api/.

import type { Coach } from '../api/contracts/my-coaches.contract';

export interface MyCoachesViewProps {
  coaches: Coach[];
  loading: boolean;
  error: boolean;
  /** Abre el flujo de invitar a un coach. */
  onInvite: () => void;
}
