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
  onChangeSort: (sort: MemberSort) => void;
  onChangeQuery: (value: string) => void;
  onRetry: () => void;
}
