// season-detail-view-props.ts — contrato visual del DETALLE de temporada (lectura).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `season-detail-view.tsx` sin pisar este contrato. Lo enforce el guard B10
// de boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// El view es puro (regla B8): recibe el planning detallado YA TIPADO desde el
// contrato del feature + estado + handlers, y emite eventos. Importa SÓLO tipos del
// contrato (`api/contracts/...`), nunca runtime — permitido por B8.
//
// F1c es SOLO LECTURA: no hay handlers de edición, crear, reordenar ni Gantt. Esos
// llegan en F2. Aquí el único evento es `onBack` (volver al listado).

import type { PlanningDetailResponse } from '../api/contracts/planning-detail.contract';

// Re-export de los tipos de dominio que el view necesita para derivar su render desde
// el árbol. El view importa SÓLO desde este contrato de props (single import type-only),
// manteniéndose limpio de imports a `api/` (regla B8) — los tipos son parte del
// contrato visible, no wiring.
export type {
  Macrocycle,
  Mesocycle,
  Microcycle,
  PeriodizationModel,
  PlanningLoadPoint,
  PlanningStatus,
  Sport,
} from '../api/contracts/_shared';
export type { PlanningDetailResponse } from '../api/contracts/planning-detail.contract';

/**
 * Props del detalle de temporada en lectura. El planning detallado es exactamente
 * la respuesta tipada del contrato (`PlanningDetailResponse` = `Planning` completo
 * con su jerarquía macro/meso/micro + summary + sport_distribution + load_series).
 * El container lo pasa tal cual; el view deriva su render del árbol.
 */
export interface SeasonDetailViewProps {
  /** Planning detallado (temporada completa). `undefined` mientras carga / si falla. */
  planning?: PlanningDetailResponse;
  /** Cargando el detalle (muestra skeleton). */
  loading: boolean;
  /** El detalle falló al cargar. */
  error: boolean;
  /** Volver a la lista de temporadas (limpia el `?id=`). */
  onBack: () => void;
}
