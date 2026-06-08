'use client';

// RecoveryVerifyContainer — wiring del flujo de recuperación vía token en la URL
// (magic-link). Recibe el token (segmento dinámico de la ruta), lo valida al
// montar y, si es válido, muestra el form de nueva contraseña. Al guardar →
// resetPasswordWithToken → éxito → push a /auth/login.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { useEffect, useState } from 'react';

import { normalizeApiError } from '@/lib/api/api-error';
import { RECOVERY_DICTIONARIES } from '@/lib/i18n/dictionaries/recovery';
import { useDict } from '@/lib/i18n/provider';
import { useTrack } from '@/shared/analytics';

import { AuthResetPasswordWithTokenRequestSchema } from '../api/contracts';
import { useResetPasswordWithTokenMutation, useVerifyResetTokenQuery } from '../api/queries';
import { evaluatePassword } from './password-strength';
import { RecoveryVerifyView } from './recovery-verify-view';
import type { RecoveryVerifyPhase } from './recovery-verify-view-props';

interface FieldErrors {
  new_password?: string;
  new_password_confirm?: string;
}

export interface RecoveryVerifyContainerProps {
  token: string;
}

export function RecoveryVerifyContainer({ token }: RecoveryVerifyContainerProps) {
  const router = useLocalizedRouter();
  const track = useTrack();
  const t = useDict(RECOVERY_DICTIONARIES);

  const verifyQuery = useVerifyResetTokenQuery({ token });

  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<{ title: string; body: string } | undefined>();

  const mutation = useResetPasswordWithTokenMutation({
    onSuccess: () => {
      track('auth.password.reset_token', {});
      router.push(ROUTES.auth.login());
      router.refresh();
    },
    onError: async (err) => {
      const apiError = await normalizeApiError(err);
      // 400/410 = token inválido o caducado durante el submit → llevar a fase invalid.
      if (apiError.status === 400 || apiError.status === 410) {
        setServerError(undefined);
        return;
      }
      setServerError({
        title: t.verify.server_error_title,
        body: t.verify.invalid_body,
      });
    },
  });

  // Si el token caduca/invalida durante el submit, el query no se re-pide solo;
  // forzamos la fase invalid cuando la mutación devuelve 4xx de token.
  const [forcedInvalid, setForcedInvalid] = useState(false);
  useEffect(() => {
    if (!mutation.error) return;
    void normalizeApiError(mutation.error).then((apiError) => {
      if (apiError.status === 400 || apiError.status === 410) {
        setForcedInvalid(true);
      }
    });
  }, [mutation.error]);

  let phase: RecoveryVerifyPhase = 'validating';
  if (forcedInvalid || verifyQuery.isError) {
    phase = 'invalid';
  } else if (verifyQuery.isSuccess) {
    phase = 'valid';
  }

  function handleSubmit() {
    setServerError(undefined);

    // Validación cliente de fortaleza (restricciones TV-141: longitud ≥ 12, zxcvbn ≥ 3).
    // Se hace antes del parse Zod para mostrar mensajes localizados y bloquear el submit.
    if (newPassword.length < 12) {
      setFieldErrors({ new_password: t.verify.too_short });
      return;
    }
    if (evaluatePassword(newPassword) < 3) {
      setFieldErrors({ new_password: t.verify.too_weak });
      return;
    }

    const parsed = AuthResetPasswordWithTokenRequestSchema.safeParse({
      token,
      new_password: newPassword,
      new_password_confirm: newPasswordConfirm,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'new_password' || field === 'new_password_confirm') {
          next[field] = issue.message;
        }
      }
      setFieldErrors(next);
      return;
    }
    setFieldErrors({});
    mutation.mutate(parsed.data);
  }

  return (
    <RecoveryVerifyView
      phase={phase}
      email={verifyQuery.data?.email}
      newPassword={newPassword}
      newPasswordConfirm={newPasswordConfirm}
      newPasswordError={fieldErrors.new_password}
      newPasswordConfirmError={fieldErrors.new_password_confirm}
      serverError={serverError}
      loading={mutation.isPending}
      requestNewLinkHref={ROUTES.auth.recovery()}
      onNewPasswordChange={setNewPassword}
      onNewPasswordConfirmChange={setNewPasswordConfirm}
      onSubmit={handleSubmit}
    />
  );
}
