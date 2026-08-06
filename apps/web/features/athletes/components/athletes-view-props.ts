// Props de la pantalla Atletas · Todos.
// La vista es pura: no consulta, no navega, no ordena. Recibe la lista ya filtrada.

import type { AthleteWeek } from '../api/contracts/athlete-week.contract';
import type {
  AthleteDetail,
  AthleteGroup,
  AthleteRequest,
  AthleteSummary,
  RosterStats,
} from '../api/contracts/athletes.contract';
import type { AttentionItem } from '../lib/athlete-attention';

/** Criterios de orden. `load` es el de por defecto: ordena por quién se está pasando. */
export type AthleteSort = 'load' | 'compliance' | 'name' | 'next';

export const ATHLETE_SORT_LABEL: Record<AthleteSort, string> = {
  load: 'Carga',
  compliance: 'Cumplimiento',
  name: 'Nombre',
  next: 'Próxima sesión',
};

/** Filtro por deporte. `code` viene del catálogo; `null` es "todos". */
export interface SportFilterOption {
  code: string | null;
  label: string;
  count: number;
}

export interface AthletesViewProps {
  athletes: AthleteSummary[];
  stats: RosterStats | null;
  sportFilters: SportFilterOption[];
  activeSport: string | null;
  sort: AthleteSort;
  /**
   * Atleta con la ficha desplegada, o `null` si están todas cerradas. UNO a la vez: con
   * varias abiertas la lista deja de ser una lista y hay que hacer scroll a ciegas para
   * comparar a dos personas, que es justo lo que la pantalla tiene que permitir.
   */
  expandedAthleteId: string | null;
  detail: AthleteDetail | null;
  /** Semana del atleta desplegado. Se pide solo al desplegar. */
  week: AthleteWeek | null;
  /** Lista de trabajo: a quién hay que mirar hoy y por qué. */
  attention: AttentionItem[];
  /** Solicitudes entrantes sin resolver (la barra lateral enseña las primeras). */
  pendingRequests: AthleteRequest[];
  /** Grupos de los que eres propietario. */
  ownedGroups: AthleteGroup[];
  isLoading: boolean;
  isError: boolean;
  isDetailLoading: boolean;
  isWeekLoading: boolean;
  /** `true` cuando hay roster pero el filtro activo no deja a nadie. */
  isFiltered: boolean;
  /** Momento de referencia para los textos relativos. Lo inyecta el contenedor. */
  now: Date;
  /** Destinos ya resueltos por el contenedor: la vista no construye rutas (regla B9). */
  requestsHref: string;
  groupsHref: string;
  billingHref: string;
  groupHref: (groupId: string) => string;
  /** Despliega el atleta, o lo cierra si ya lo estaba. */
  onToggleAthlete: (athleteId: string) => void;
  onChangeSport: (code: string | null) => void;
  onChangeSort: (sort: AthleteSort) => void;
  onRetry: () => void;
}
