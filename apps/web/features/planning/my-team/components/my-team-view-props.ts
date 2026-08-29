// my-team-view-props.ts — contrato visual de la pantalla planning/my-team (R015).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato. Sólo tipos del contrato (B8): el view no toca api/ runtime.

import type { TeamMemberChange } from '../api/contracts/member-activity.contract';
import type { TeamMember, TeamPermission, TeamSeasonRef } from '../api/contracts/my-team.contract';

/**
 * EL REGISTRO DE UNA PERSONA, con el estado de pedirlo dentro.
 *
 * Los tres estados van juntos y no en tres props paralelas porque son de UNA persona:
 * con `loading` y `error` sueltos, tener a cinco desplegados obligaría al view a cruzar
 * tres listas por id, y el primer despiste pinta el error de uno en el panel de otro.
 */
export interface MemberActivity {
  entries: TeamMemberChange[];
  /** El servidor tiene más de lo que cabe en una página. */
  hasMore: boolean;
  loading: boolean;
  error: boolean;
}

export interface MyTeamViewProps {
  members: TeamMember[];
  /** Nombre del equipo (opcional: puede no estar nombrado). */
  teamName?: string;
  /**
   * La temporada que el servidor resolvió, tal cual llegó. El view NO la deduce del
   * slug de la URL: reconstruir el nombre de un slug pierde tildes y mayúsculas, y
   * sobre todo un slug obsoleto seguiría resolviendo a la temporada correcta con el
   * nombre equivocado. `null` = se está mirando sin temporada, y entonces la pantalla
   * no puede —ni debe— afirmar nada "de esta temporada".
   */
  season: TeamSeasonRef | null;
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
  /** Calendario de esta temporada. Idem: la ruta la pone el borde (B9). */
  calendarHref: string;
  /** id del miembro con una mutación en vuelo: su fila se bloquea. */
  pendingId: string | null;
  /**
   * Qué miembros tienen su panel de trabajo abierto. Vive en el borde y no dentro del
   * view para que una mutación que reordena el roster no cierre lo que estabas mirando.
   */
  expandedIds: ReadonlySet<string>;
  /**
   * QUÉ HA HECHO cada miembro desplegado. Sólo lleva a los que están abiertos: el
   * registro se pide al desplegar, no al entrar en la pantalla.
   *
   * Que un id NO esté en el mapa y que esté con la lista vacía son cosas distintas y el
   * view las pinta distinto: lo primero es "aún no se ha pedido", lo segundo es "no hay
   * registro de esta persona", que es una respuesta y hay que decirla con palabras.
   */
  activityByMember: ReadonlyMap<string, MemberActivity>;
  /** Abre/cierra el panel de un miembro. */
  onToggleMember: (memberId: string) => void;
  /** Vuelve a pedir el registro de UN miembro tras un error suyo. */
  onRetryActivity: (memberId: string) => void;
  onRetry: () => void;
  /** Abre el flujo de invitar a alguien al equipo. */
  onInvite: () => void;
  onResendInvite: (memberId: string) => void;
  /**
   * Como fue el ULTIMO reenvio, y de quien.
   *
   * Entra por props y no vive en la vista porque quien conoce el resultado de la
   * mutacion es el contenedor. `null` = todavia no se ha reenviado nada en esta sesion.
   */
  reenvio?: { memberId: string; estado: 'ok' | 'error' } | null;
  /** Abre el panel de permisos de un coach asistente. */
  onOpenPermissions: (memberId: string) => void;
  /** Abre la confirmación de quitar del equipo / cancelar invitación. */
  onRemove: (memberId: string) => void;
}

export type { TeamPermission };
