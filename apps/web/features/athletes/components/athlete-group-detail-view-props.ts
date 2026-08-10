// Props del detalle de grupo.

import type { AthleteWeek } from '../api/contracts/athlete-week.contract';
import type {
  AthleteDetail,
  AthleteGroupDetail,
  GroupMember,
} from '../api/contracts/athletes.contract';
import type { WeekRange } from './athletes-view-props';

/** Orden de la tabla de miembros. `volume` es el de por defecto: es la tabla del club. */
export type MemberSort = 'volume' | 'compliance' | 'name' | 'recent';

export interface AthleteGroupDetailViewProps {
  group: AthleteGroupDetail | null;
  /** Miembros ya ordenados y filtrados por el contenedor. */
  members: GroupMember[];
  /** Los cinco primeros por volumen: la tabla de la semana. */
  leaderboard: GroupMember[];
  sort: MemberSort;
  query: string;
  isLoading: boolean;
  isError: boolean;
  isNotFound: boolean;
  now: Date;
  backHref: string;
  /**
   * Miembro con la ficha desplegada, o `null`. Uno a la vez, igual que en el roster: la
   * tabla del grupo se lee comparando filas, y con tres fichas abiertas ya no hay tabla.
   */
  expandedMemberId: string | null;
  /** Ficha del atleta en tu roster. Solo se ofrece para quien tiene `athleteId`. */
  athleteHref: (athleteId: string) => string;

  /**
   * LA FICHA COMPLETA del miembro desplegado, cuando además es atleta tuyo.
   *
   * Es el mismo `AthleteDetail` y la misma `AthleteWeek` que pinta el roster, y se
   * renderiza con el MISMO componente (`AthleteRecord`). No es una decisión estética: un
   * miembro de tu grupo y un atleta de tu lista son la misma persona, y enseñarle media
   * ficha aquí y la entera allí obliga a saltar de pantalla para ver su semana.
   *
   * `null` para quien NO entrena contigo: de ese sólo sabemos lo que el grupo registra
   * (volumen, cumplimiento, última actividad), y eso es lo que se enseña. No se rellena
   * con nada inventado.
   */
  memberDetail: AthleteDetail | null;
  memberWeeks: AthleteWeek[];
  memberWeekCount: WeekRange;
  isMemberDetailLoading: boolean;
  isMemberWeekLoading: boolean;

  /** Destinos de la fila de acciones de la ficha, ya resueltos (regla B9). */
  sessionHref: (sessionId: string) => string;
  assignPlanHref: (athleteId: string) => string;
  scheduleHref: (athleteId: string) => string;
  reportHref: (athleteId: string) => string;
  /** Facturación filtrada por el cliente de ese atleta (`AthleteDetail.clientId`). */
  invoicesHref: (clientId: string) => string;

  /** Abre la conversación. Lo inyecta la capa de composición: mensajería es otra feature (B1). */
  onMessageAthlete: ((athleteId: string) => void) | null;
  isMessageBusy: boolean;
  messageError: boolean;

  /**
   * Abre EL MURO DEL GRUPO (`POST messaging/threads {groupId}`). Se inyecta igual que
   * `onMessageAthlete` y por el mismo motivo (B1), pero es otra acción: aquel escribe a
   * UNA persona y éste al grupo entero, cuyos destinatarios los decide la membresía del
   * grupo en cada envío y no una lista copiada al crear la conversación.
   *
   * `null` mientras no haya capa de mensajería montada: el botón se deshabilita en vez
   * de fingir, que es lo que hacía antes.
   */
  onMessageGroup: (() => void) | null;
  isGroupMessageBusy: boolean;
  groupMessageError: boolean;

  /** Abre los ajustes del grupo (`PATCH athletes/groups/{id}`). `null` si no eres propietario. */
  onOpenSettings: (() => void) | null;

  onChangeMemberWeekCount: (count: WeekRange) => void;
  onToggleMember: (memberId: string) => void;
  onChangeSort: (sort: MemberSort) => void;
  onChangeQuery: (value: string) => void;
  /** Abre el diálogo de invitación. Los tres botones de "invitar" son el mismo gesto. */
  onOpenInvite: () => void;
  onRetry: () => void;
}
