// step-deportes-view-props.ts — CONTRATO de la pantalla Deportes (frame R004.C020).
// SSoT de la costura view↔container (split-on-export, guard B10).

import type { SportCode } from '../api/contracts';
import type { OnboardingSportOption } from '../lib/sport-options';

export interface StepDeportesViewProps {
  /**
   * Deportes ofrecibles, resueltos desde el CATÁLOGO (`GET /sports-catalog/sports`).
   * La vista no sabe cuántos son ni cuáles: los pinta y ya. Antes iteraba una lista
   * cableada de ocho entradas que no coincidía con el catálogo.
   */
  sports: ReadonlyArray<OnboardingSportOption>;
  /** El catálogo aún no ha llegado → esqueleto, nunca pantalla en blanco. */
  catalogPending: boolean;
  /** El catálogo falló → aviso + reintentar. Un fallo es un estado, no una excepción. */
  catalogError: boolean;
  /** El catálogo respondió sin deportes activos → aviso propio, no una rejilla vacía. */
  catalogEmpty: boolean;
  onRetryCatalog: () => void;
  /** `code` de los deportes seleccionados (multi-select). */
  selected: ReadonlyArray<SportCode>;
  /** `code` del deporte principal (corona), null si ninguno. */
  primary: SportCode | null;
  /**
   * Nombres de los deportes que sugiere SIKU, ya resueltos contra el catálogo. Vacío
   * si ninguno existe hoy — entonces el panel de sugerencia no se pinta.
   */
  suggestedSportNames: ReadonlyArray<string>;
  /** true cuando el user intentó avanzar sin selección. */
  errorEmpty: boolean;
  /** Mensaje de error de red al guardar. */
  errorMessage?: string;
  saving: boolean;
  canProceed: boolean;
  onToggle: (code: SportCode) => void;
  onMakePrimary: (code: SportCode) => void;
  onApplyAiSuggestion: () => void;
  onNext: () => Promise<boolean> | boolean;
}
