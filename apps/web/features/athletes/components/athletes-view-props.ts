// Props de la pantalla Atletas · Todos (maestro-detalle).
// La vista es pura: no consulta, no navega, no ordena. Recibe la lista ya filtrada.

import type {
  AthleteDetail,
  AthleteSummary,
  RosterStats,
} from '../api/contracts/athletes.contract';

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
  selectedAthleteId: string | null;
  detail: AthleteDetail | null;
  isLoading: boolean;
  isError: boolean;
  isDetailLoading: boolean;
  /** `true` cuando hay roster pero el filtro activo no deja a nadie. */
  isFiltered: boolean;
  /** Momento de referencia para los textos relativos. Lo inyecta el contenedor. */
  now: Date;
  onSelectAthlete: (athleteId: string) => void;
  onChangeSport: (code: string | null) => void;
  onChangeSort: (sort: AthleteSort) => void;
  onRetry: () => void;
}
