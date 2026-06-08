// groups-view-props.ts — contrato visual de social-training/groups (R023).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.

import type { TrainingGroup } from '../api/contracts/groups.contract';

export interface GroupsViewProps {
  groups: TrainingGroup[];
  loading: boolean;
  error: boolean;
  /** id del grupo con una acción join/leave en curso (o null). */
  pendingId: string | null;
  onJoin: (group: TrainingGroup) => void;
  onLeave: (group: TrainingGroup) => void;
}
