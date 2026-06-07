// step-deportes-view-props.ts — CONTRATO de la pantalla Deportes (frame R004.C020).
// SSoT de la costura view↔container (split-on-export, guard B10).

import type { SportSlug } from '../api/contracts';

export interface StepDeportesViewProps {
  /** Deportes seleccionados (multi-select). */
  selected: ReadonlyArray<SportSlug>;
  /** Deporte principal (corona), null si ninguno. */
  primary: SportSlug | null;
  /** Etiquetas localizadas por slug. */
  sportLabels: Record<SportSlug, string>;
  /** true cuando el user intentó avanzar sin selección. */
  errorEmpty: boolean;
  /** Mensaje de error de red al guardar. */
  errorMessage?: string;
  saving: boolean;
  canProceed: boolean;
  onToggle: (slug: SportSlug) => void;
  onMakePrimary: (slug: SportSlug) => void;
  onApplyAiSuggestion: () => void;
  onNext: () => Promise<boolean> | boolean;
}
