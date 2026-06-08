// my-team-view-props.ts — contrato visual de la pantalla planning/my-team (R015).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. Sólo tipos del contrato (B8): el view no toca api/ runtime.

import type { TeamMember } from '../api/contracts/my-team.contract';

export interface MyTeamViewProps {
  members: TeamMember[];
  /** Nombre del equipo (opcional: puede no estar nombrado). */
  teamName?: string;
  loading: boolean;
  error: boolean;
  /** Abre el flujo de invitar a un miembro del equipo. */
  onInvite: () => void;
}
