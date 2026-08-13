// step-perfil-view-props.ts — CONTRATO de la pantalla Perfil (frame R004.C010).
// SSoT de la costura view↔container (split-on-export, guard B10).
// Paso OBLIGATORIO (mandatory).

import type { PerfilStep } from '../api/contracts';

export type PerfilFormState = Partial<PerfilStep>;
export type PerfilFieldErrors = Partial<Record<keyof PerfilStep, string>>;
export type PerfilTouched = Partial<Record<keyof PerfilStep, boolean>>;

export interface StepPerfilViewProps {
  form: PerfilFormState;
  errors: PerfilFieldErrors;
  touched: PerfilTouched;
  /** Edad calculada de birthdate, null si inválida. */
  age: number | null;
  validating: boolean;
  canProceed: boolean;
  /** Mensaje de error de red al guardar. */
  errorMessage?: string;
  onFieldChange: <K extends keyof PerfilStep>(
    key: K,
    value: PerfilStep[K] | null | undefined,
  ) => void;
  onFieldBlur: (key: keyof PerfilStep) => void;
  onNext: () => Promise<boolean> | boolean;
}
