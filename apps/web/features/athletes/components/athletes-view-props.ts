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

/** Horizonte de la tira semanal de la ficha: una semana o dos. No hay más opciones a propósito. */
export type WeekRange = 1 | 2;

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
  /**
   * Semanas del atleta desplegado, en orden. Se piden solo al desplegar.
   *
   * Es un ARRAY y no una semana suelta porque el entrenador programa mirando el horizonte
   * corto: lo que queda de ésta y lo que ya está puesto en la siguiente. Con `weekCount = 1`
   * trae una; con 2, dos. La vista pinta las que le lleguen y no adivina cuántas hay.
   */
  weeks: AthleteWeek[];
  /** Cuántas semanas enseña la tira. Por defecto una: dos es una decisión, no el estado normal. */
  weekCount: WeekRange;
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
  /**
   * Editor de UNA sesión de la tira semanal. Pulsar una sesión en la ficha lleva al sitio
   * donde esa sesión se modifica de verdad, que es el editor, y no abre un duplicado del
   * editor dentro de Atletas.
   */
  sessionHref: (sessionId: string) => string;
  /**
   * Las tres acciones de la ficha que son NAVEGACIÓN, no operación.
   *
   * Ninguna necesita endpoint nuevo: las pantallas de plan, calendario y rendimiento
   * ya saben mirar a otra persona (`lib/coaching/subject.ts`, el sujeto viaja en la
   * URL como `?athlete=<id>`). Abrirlas con ese parámetro es todo lo que hace falta —
   * lo contrario sería duplicar dentro de Atletas tres pantallas que ya existen.
   *
   * Son funciones de href y no callbacks porque el destino es una URL: así el botón
   * es un enlace de verdad (se puede abrir en otra pestaña, copiar y compartir) en
   * vez de un `onClick` que empuja al router.
   */
  assignPlanHref: (athleteId: string) => string;
  scheduleHref: (athleteId: string) => string;
  reportHref: (athleteId: string) => string;
  /** Facturación filtrada por el cliente de ese atleta (`AthleteDetail.clientId`). */
  invoicesHref: (clientId: string) => string;
  /**
   * Abre la conversación con ese atleta. ÉSTA no es navegación: hay que resolver
   * antes cuál es el hilo con esa persona (`POST messaging/threads`, buscar-o-crear),
   * y sólo después se navega. Como la mensajería es otra feature, el cableado entra
   * por props desde la capa de composición (`components/athletes/`, regla B1).
   *
   * `null` cuando la pantalla se monta sin esa capa: entonces el botón se deshabilita
   * en vez de fingir que funciona.
   */
  onMessageAthlete: ((athleteId: string) => void) | null;
  /** Hay una conversación abriéndose: el botón lo dice y no admite un segundo clic. */
  isMessageBusy: boolean;
  /** El intento de abrir la conversación falló. Se dice en la propia fila de acciones. */
  messageError: boolean;
  /** Despliega el atleta, o lo cierra si ya lo estaba. */
  onToggleAthlete: (athleteId: string) => void;
  onChangeSport: (code: string | null) => void;
  onChangeSort: (sort: AthleteSort) => void;
  onChangeWeekCount: (count: WeekRange) => void;
  /** Abre el diálogo de invitación. Los tres botones de "invitar" son el mismo gesto. */
  onOpenInvite: () => void;
  onRetry: () => void;
}
