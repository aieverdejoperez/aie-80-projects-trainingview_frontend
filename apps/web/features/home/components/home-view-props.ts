// home-view-props.ts — contrato visual de la pantalla home (Figma 19681:28040).
//
// Archivo propio (no inline en el view) para que un re-export de Figma regenere
// `home-view.tsx` sin pisar el contrato (guard B10).

import type { HomeDashboardResponse } from '../api/contracts';

// Re-export de los tipos de widget para que `home-view.tsx` (capa visual) NO
// importe de api/ (guard B8). El view consume estos tipos vía este contrato.
export type {
  HomeAthleteAlert,
  HomeBusiness,
  HomeCoachAthletes,
  HomeCommunity,
  HomeDevice,
  HomeFeedPost,
  HomeMessage,
  HomeNextEvent,
  HomeObjective,
  HomePerformance,
  HomeSeason,
  HomeStat,
  HomeTrainingLoad,
  HomeWeek,
  HomeScheduleSession,
} from '../api/contracts';

export interface HomeViewProps {
  /** Datos del dashboard (userName + stats + widgets). undefined mientras carga. */
  dashboard?: HomeDashboardResponse;
  /** Fetch del contrato GET home/dashboard en curso. */
  loading: boolean;
  /** Si ha ocurrido un error al cargar el dashboard. */
  isError?: boolean;
  /** Indica si el usuario lo ve como deportista (para los "primeros pasos") */
  isAthlete?: boolean;
  /** Reintenta la petición. */
  onRetry?: () => void;
  /**
   * [F5] Click en la CTA del banner SIKU (señal 'accepted' del turno diario).
   * undefined cuando el banner es el fallback mockeado (sin turno real que votar).
   */
  onSikuApply?: () => void;
  /** "Revisar" del banner SIKU: despliega el razonamiento. */
  onSikuReview?: () => void;
  /** CTA "Nueva sesión" de la cabecera. */
  onNewSession: () => void;
  /** "Iniciar sesión" de la tarjeta de hoy. */
  onStartSession: () => void;
  /**
   * Acción de una fila de "Necesitan atención": ajustar la carga del atleta o
   * escribirle. El container decide el destino.
   */
  onAthleteAction: (athleteId: string, action: 'adjust' | 'message') => void;
  /** Envío del composer de Mensajes. */
  onSendMessage: (text: string) => void;

  // ── LA TEMPORADA QUE TIENES Y NO ESTÁ ACTIVA ────────────────────────────────
  //
  // El inicio sólo pinta la temporada en estado `activa`, y una recién creada nace en
  // `borrador`. Hasta hoy el hueco decía «ábrela y actívala» y esa acción NO EXISTÍA en
  // ninguna pantalla del producto. Ahora la lista llega aquí y se activa desde aquí.
  /** Temporadas que existen y no están activas. Vacío = no tienes ninguna. */
  temporadasActivables?: {
    id: string;
    name: string;
    estado: string;
    activable: boolean;
  }[];
  /** Activar una. `undefined` mientras la capa de composición no la haya cableado. */
  onActivarTemporada?: (id: string) => void;
  /** id de la temporada que se está activando ahora mismo, o `null`. */
  activandoTemporadaId?: string | null;
}
