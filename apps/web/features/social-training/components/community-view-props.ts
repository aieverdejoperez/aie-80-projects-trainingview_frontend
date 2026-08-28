// Contrato visual de «Descubrir» (R023 — `/social-training`).
//
// Fichero propio porque lo exige el guard B10, y con razón: el view es PURO —la forma de
// los datos y los callbacks que el contenedor cablea— y tenerlo aparte permite que un
// re-export de diseño regenere la vista sin pisar el contrato.

import type { TrainingChallenge } from '../challenges/api/contracts/challenges.contract';
import type { TrainingEvent } from '../events/api/contracts/events.contract';
import type { GamificationSummaryResponse } from '../gamification/api/contracts/gamification.contract';
import type { TrainingGroup } from '../groups/api/contracts/groups.contract';
import type { SharedRoute } from '../routes/api/contracts/routes.contract';

export interface CommunityViewProps {
  challenges: TrainingChallenge[];
  groups: TrainingGroup[];
  events: TrainingEvent[];
  /** Rutas compartidas. Tienen endpoint real y faltaban en el buscador. */
  routes: SharedRoute[];
  /** Solo se usa para el distintivo de nivel de la cabecera. `null` si no ha cargado. */
  gamification: GamificationSummaryResponse | null;
  loading: boolean;
  /**
   * `true` solo cuando han fallado TODAS las consultas. Con `||` una sola caída tapaba el
   * hub entero; el Figma (5m) separa «lo social falló» de «la pantalla falló».
   */
  error: boolean;
  onJoinChallenge: (id: string) => void;
  onToggleGroup: (id: string, isMember: boolean) => void;
  onRsvpEvent: (id: string) => void;
  onToggleRoute: (ruta: SharedRoute) => void;
  /** Reintenta la carga tras una avería. Antes el error no tenía salida ninguna. */
  onRetry: () => void;
}
