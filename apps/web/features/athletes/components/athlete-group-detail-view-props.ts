// Props del detalle de grupo.

import type { AthleteGroupDetail, GroupMember } from '../api/contracts/athletes.contract';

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
  onToggleMember: (memberId: string) => void;
  onChangeSort: (sort: MemberSort) => void;
  onChangeQuery: (value: string) => void;
  onRetry: () => void;
}
