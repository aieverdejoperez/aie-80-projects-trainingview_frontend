'use client';

// security-container.tsx — wiring de settings/security · cambio de contraseña
// (R24.C02 §1). Cablea useChangePasswordMutation, validación Zod
// (ChangePasswordRequestSchema), validación local extra (force-differ + fuerza
// mínima), mapping de errores de servidor a copy legible y estado de éxito (nº de
// sesiones revocadas). Renderiza <SecurityView/>.
//
// Migrado de components/settings/password-change-form.tsx (react-hook-form) al patrón
// canónico draft + Zod en submit (igual que el resto de containers del feature).
//
// Heurística de fuerza inlined (length + variety): el legacy la importaba de
// @/features/auth (evaluatePassword), pero eso sería cross-feature (B1). Es lógica
// pura local; el view la pinta con el primitive PasswordMeter de @/shared/ui.

import { useMemo, useState } from 'react';

import { normalizeApiError } from '@/lib/api/api-error';
import type { PasswordStrength } from '@/shared/ui';

import { ChangePasswordRequestSchema } from '../api/contracts/security.contract';
import { useChangePasswordMutation } from '../api/queries';
import { SecurityView } from './security-view';
import type {
  SecurityErrorBanner,
  SecurityFieldErrors,
  SecurityFormValues,
} from './security-view-props';

type ErrorKind = 'invalid_credentials' | 'weak' | 'mismatch' | 'must_differ' | 'generic';

const EMPTY_VALUES: SecurityFormValues = {
  current_password: '',
  new_password: '',
  new_password_confirm: '',
};

// Heurística local (length + variety) — equivalente a auth/evaluatePassword (0..4).
function evaluatePasswordScore(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score++;
  return Math.min(score, 4);
}

// Mapea score 0..4 a la escala del primitive PasswordMeter ('weak'|'fair'|'good'|'strong').
function toStrength(score: number): PasswordStrength {
  if (score <= 1) return 'weak';
  if (score === 2) return 'fair';
  if (score === 3) return 'good';
  return 'strong';
}

function errorCopy(kind: ErrorKind): SecurityErrorBanner {
  switch (kind) {
    case 'invalid_credentials':
      return {
        title: 'Contraseña actual incorrecta',
        body: 'No coincide con tu contraseña activa. Vuelve a intentarlo.',
      };
    case 'weak':
      return {
        title: 'Contraseña demasiado débil',
        body: 'Usa al menos 8 caracteres y mezcla mayúsculas, minúsculas, números o símbolos.',
      };
    case 'mismatch':
      return {
        title: 'Las contraseñas no coinciden',
        body: 'La nueva contraseña y su confirmación deben ser idénticas.',
      };
    case 'must_differ':
      return {
        title: 'Elige una contraseña nueva',
        body: 'No puedes reutilizar tu contraseña actual.',
      };
    default:
      return {
        title: 'No hemos podido cambiar la contraseña',
        body: 'Inténtalo de nuevo en unos segundos.',
      };
  }
}

export function SecurityContainer() {
  const [values, setValues] = useState<SecurityFormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<SecurityFieldErrors>({});
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);
  const [successRevoked, setSuccessRevoked] = useState<number | null>(null);

  const mutation = useChangePasswordMutation({
    onSuccess: (response) => {
      setSuccessRevoked(response.sessionsInvalidated);
      setValues(EMPTY_VALUES);
      setErrors({});
      // Auto-ocultar el banner success tras 6s.
      setTimeout(() => setSuccessRevoked(null), 6000);
    },
    onError: async (error) => {
      const apiError = await normalizeApiError(error);
      if (apiError.code === 'invalid_credentials') setErrorKind('invalid_credentials');
      else if (apiError.code === 'password_invalid') setErrorKind('weak');
      else setErrorKind('generic');
    },
  });

  const newScore = useMemo(() => evaluatePasswordScore(values.new_password), [values.new_password]);

  const dirty =
    values.current_password.length > 0 ||
    values.new_password.length > 0 ||
    values.new_password_confirm.length > 0;

  // Habilita el submit cuando los 3 campos están + la nueva alcanza fuerza mínima (≥2),
  // replicando exactamente la condición del legacy.
  const canSubmit =
    values.current_password.length > 0 &&
    values.new_password.length > 0 &&
    values.new_password_confirm.length > 0 &&
    newScore >= 2;

  const handleChange = <K extends keyof SecurityFormValues>(
    key: K,
    value: SecurityFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleDiscard = () => {
    setValues(EMPTY_VALUES);
    setErrors({});
    setErrorKind(null);
  };

  const handleSubmit = () => {
    setErrorKind(null);
    setSuccessRevoked(null);

    const parsed = ChangePasswordRequestSchema.safeParse(values);
    if (!parsed.success) {
      const next: SecurityFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'new_password' && issue.message === 'must_be_different') {
          next.new_password = 'No puede coincidir con tu contraseña actual.';
        } else if (field === 'new_password_confirm' && issue.message === 'mismatch') {
          next.new_password_confirm = 'Las contraseñas no coinciden.';
        } else if (
          field === 'current_password' ||
          field === 'new_password' ||
          field === 'new_password_confirm'
        ) {
          next[field] =
            field === 'current_password'
              ? 'Indica tu contraseña actual.'
              : 'Mínimo 8 caracteres, máximo 128.';
        }
      }
      setErrors(next);
      return;
    }
    setErrors({});

    // Validación local extra (defensa en profundidad — Zod ya cubre force-differ).
    if (parsed.data.new_password === parsed.data.current_password) {
      setErrorKind('must_differ');
      return;
    }
    if (evaluatePasswordScore(parsed.data.new_password) < 2) {
      setErrorKind('weak');
      return;
    }

    mutation.mutate(parsed.data);
  };

  return (
    <SecurityView
      values={values}
      errors={errors}
      passwordStrength={toStrength(newScore)}
      showStrength={values.new_password.length > 0}
      submitting={mutation.isPending}
      dirty={dirty}
      canSubmit={canSubmit}
      errorBanner={errorKind ? errorCopy(errorKind) : null}
      successRevoked={successRevoked}
      onChange={handleChange}
      onSubmit={handleSubmit}
      onDiscard={handleDiscard}
    />
  );
}
