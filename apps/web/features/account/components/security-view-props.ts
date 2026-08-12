// security-view-props.ts — contrato visual de settings/security (R24.C02 §1).
// Archivo propio (guard B10) para que un re-export de diseño regenere el view sin
// pisar el contrato.
//
// Migra el cambio de contraseña de components/settings/password-change-form.tsx al
// split view/container. 2FA + sesiones + security events siguen pendientes (contratos
// + MSW listos en security.contract.ts; se añadirán como pantallas/slices propios).

import type { PasswordStrength } from '@/shared/ui';

export interface SecurityFormValues {
  current_password: string;
  new_password: string;
  new_password_confirm: string;
}

export type SecurityFieldErrors = Partial<Record<keyof SecurityFormValues, string>>;

/** Banner de error de alto nivel (mapea errorKind del legacy a copy). */
export interface SecurityErrorBanner {
  title: string;
  body: string;
}

export interface SecurityViewProps {
  values: SecurityFormValues;
  errors: SecurityFieldErrors;
  /** Fuerza de la nueva contraseña para el medidor (PasswordMeter). */
  passwordStrength: PasswordStrength;
  /** Mostrar el medidor (solo cuando hay nueva contraseña escrita). */
  showStrength: boolean;
  /** Enviando el cambio. */
  submitting: boolean;
  /** Hay cambios sin guardar. */
  dirty: boolean;
  /** El formulario es válido (habilita el submit). */
  canSubmit: boolean;
  /** Banner de error de alto nivel, o null. */
  errorBanner?: SecurityErrorBanner | null;
  /** Nº de otras sesiones revocadas tras un cambio correcto, o null si no hubo éxito. */
  successRevoked?: number | null;
  onChange: <K extends keyof SecurityFormValues>(key: K, value: SecurityFormValues[K]) => void;
  onSubmit: () => void;
  onDiscard: () => void;
}
