// season-detail-view-props.ts — contrato visual del DETALLE de temporada.
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `season-detail-view.tsx` sin pisar este contrato. Lo enforce el guard B10
// de boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// El view es puro (regla B8): recibe el planning detallado YA TIPADO desde el
// contrato del feature + estado + handlers, y emite eventos. Importa SÓLO tipos del
// contrato (`api/contracts/...`), nunca runtime — permitido por B8.
//
// F1c era SOLO LECTURA. F2 añade el editor jerárquico inline (crear/borrar ciclos).
// Los props de edición son opcionales (undefined = view en modo lectura sin controles
// de edición; el container de F1 los omite sin cambios).

// Doctrina Temporada≠Planificación: el árbol del board es la PLANIFICACIÓN
// activa (plan-detail.contract). El alias conserva el nombre viejo del tipo
// para no tocar la view (regenerable); F4 renombra la prop `planning` → plan.
import type { PlanDetailResponse as PlanningDetailResponse } from '../api/contracts/plan-detail.contract';
import type { PlanVersionSummary } from '../api/contracts/plan-versions.contract';
import type { PlanificationVisibilityResponse } from '../api/contracts/planification-visibility.contract';

// Re-export de los tipos de dominio que el view necesita para derivar su render desde
// el árbol. El view importa SÓLO desde este contrato de props (single import type-only),
// manteniéndose limpio de imports a `api/` (regla B8) — los tipos son parte del
// contrato visible, no wiring.
export type {
  Day,
  Macrocycle,
  MesoType,
  Mesocycle,
  MicroFocus,
  Microcycle,
  PeriodizationModel,
  PlanningLoadPoint,
  PlanningStatus,
  Session,
  Sport,
} from '../api/contracts/_shared';
export type { PlanDetailResponse as PlanningDetailResponse } from '../api/contracts/plan-detail.contract';
export type { PlanificationVisibilityResponse } from '../api/contracts/planification-visibility.contract';

// ─── Tipos para los argumentos de creación en F2 (sin depender del contrato ───
// de mutations, que sería un import de api/ — los inline como alias simples).

export interface CreateMacroArgs {
  name: string;
  start_date: string;
  end_date: string;
}

export interface CreateMesoArgs {
  name: string;
  start_date: string;
  end_date: string;
}

export interface CreateMicroArgs {
  name: string;
  start_date: string;
  end_date: string;
}

/**
 * Props del detalle de temporada. El planning detallado es exactamente
 * la respuesta tipada del contrato (`PlanningDetailResponse` = `Planning` completo
 * con su jerarquía macro/meso/micro + summary + sport_distribution + load_series).
 * El container lo pasa tal cual; el view deriva su render del árbol.
 *
 * Los props F2 (`editMode`, callbacks de ciclo) son OPCIONALES: el container de
 * F1 los omite sin cambios; el container de F2 los rellena para activar la edición.
 */
export interface SeasonDetailViewProps {
  /** Planning detallado (temporada completa). `undefined` mientras carga / si falla. */
  planning?: PlanningDetailResponse;
  /** Cargando el detalle (muestra skeleton). */
  loading: boolean;
  /** El detalle falló al cargar. */
  error: boolean;
  visibility?: { isPublic: boolean };
  visibilityLoading: boolean;
  visibilityError: boolean;
  visibilityChanging: boolean;
  onToggleVisibility?: () => void;
  planificationVisibility?: PlanificationVisibilityResponse;
  planificationVisibilityLoading?: boolean;
  planificationVisibilityError?: boolean;
  planificationVisibilityChanging?: boolean;
  onSetPlanificationVisibility?: (isPublic: boolean | null) => void;
  planVersions?: ReadonlyArray<PlanVersionSummary>;
  planVersionsLoading?: boolean;
  planVersionsChanging?: boolean;
  planVersionsError?: boolean;
  onSelectPlan?: (planificationId: string) => void;
  onCreatePlan?: () => void;
  /** Volver a la lista de temporadas (limpia el `?id=`). */
  onBack: () => void;
  /** Semana actual de la temporada (1-based) para el marcador HOY en la línea temporal. */
  currentWeek?: number;

  // ── F2: editor jerárquico (opcionales; si no se pasan, el view es read-only) ──
  /** El usuario está en modo edición (muestra controles de crear/borrar). */
  editMode?: boolean;
  /** Hay una mutación de ciclo en curso (desactiva botones para evitar doble envío). */
  editLoading?: boolean;
  /** Activa / desactiva el modo edición. */
  onToggleEdit?: () => void;
  /** Crear un macrociclo con los args mínimos. */
  onCreateMacro?: (args: CreateMacroArgs) => void;
  /** Borrar un macrociclo (por id). */
  onDeleteMacro?: (macroId: string) => void;
  /** Crear un mesociclo dentro de un macrociclo. */
  onCreateMeso?: (macroId: string, args: CreateMesoArgs) => void;
  /** Borrar un mesociclo (macroId + mesoId). */
  onDeleteMeso?: (macroId: string, mesoId: string) => void;
  /** Crear un microciclo dentro de un mesociclo. */
  onCreateMicro?: (macroId: string, mesoId: string, args: CreateMicroArgs) => void;
  /** Borrar un microciclo (macroId + mesoId + microId). */
  onDeleteMicro?: (macroId: string, mesoId: string, microId: string) => void;

  // ── F3: callbacks para abrir modales de edición de ciclos ────────────────
  /** Abrir modal de edición de un macrociclo. */
  onEditMacro?: (macro: import('../api/contracts/_shared').Macrocycle) => void;
  /** Abrir modal de edición de un mesociclo (necesita macroId para el contexto). */
  onEditMeso?: (macroId: string, meso: import('../api/contracts/_shared').Mesocycle) => void;
  /** Abrir modal de edición de un microciclo (necesita macroId + mesoId). */
  onEditMicro?: (
    macroId: string,
    mesoId: string,
    micro: import('../api/contracts/_shared').Microcycle,
  ) => void;
}
