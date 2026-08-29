// Props de Atletas · Grupos.

import type { AthleteGroup } from '../api/contracts/athletes.contract';

/** Pestañas de la pantalla. Se derivan de `membership`, no son listas distintas. */
export type GroupScope = 'mine' | 'discover';

export const GROUP_SCOPE_LABEL: Record<GroupScope, string> = {
  mine: 'Mis grupos',
  discover: 'Descubre',
};

export interface AthleteGroupsViewProps {
  groups: AthleteGroup[];
  scope: GroupScope;
  /** Recuento por pestaña, para que la pestaña diga cuántos hay antes de entrar. */
  counts: Record<GroupScope, number>;
  totalMembers: number;
  isLoading: boolean;
  isError: boolean;
  now: Date;
  onChangeScope: (scope: GroupScope) => void;
  onRetry: () => void;
  /** Abre el alta de grupo. Antes el boton no llamaba a nada. */
  onCrearGrupo: () => void;
}
