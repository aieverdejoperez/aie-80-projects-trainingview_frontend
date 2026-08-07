// my-team-view-props.ts — contrato visual de la pantalla planning/my-team (R015).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. Sólo tipos del contrato (B8): el view no toca api/ runtime.

import type { TeamMember, TeamPermission } from '../api/contracts/my-team.contract';

export interface MyTeamViewProps {
  members: TeamMember[];
  /** Nombre del equipo (opcional: puede no estar nombrado). */
  teamName?: string;
  loading: boolean;
  error: boolean;
  /**
   * Instante ÚNICO de este render. Baja como prop en vez de leerse en cada fila para
   * que dos filas no puedan caer a lados distintos de la medianoche y decir "hoy" y
   * "ayer" del mismo instante (ver features/planning/roster-dates.ts).
   */
  now: Date;
  /** Destino de "Mensaje". Lo construye el container: el view no conoce rutas (B9). */
  messagesHref: string;
  /** Calendario de la temporada centrado en un atleta. Idem: la ruta la pone el borde. */
  athleteCalendarHref: (athleteId: string) => string;
  /** id del miembro con una mutación en vuelo: su fila se bloquea. */
  pendingId: string | null;
  onRetry: () => void;
  /** Abre el flujo de invitar a alguien al equipo. */
  onInvite: () => void;
  onResendInvite: (memberId: string) => void;
  /** Abre el panel de permisos de un coach asistente. */
  onOpenPermissions: (memberId: string) => void;
  /** Abre la confirmación de quitar del equipo / cancelar invitación. */
  onRemove: (memberId: string) => void;
}

export type { TeamPermission };
