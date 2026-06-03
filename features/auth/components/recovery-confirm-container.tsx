'use client';

import { ROUTES } from '@/lib/routes/gen';
// RecoveryConfirmContainer — wiring de /recovery/confirm (paso 2).
// Pre-rellena email desde query string. Maps backend error codes a UI legible.
//
// TV-548 — Fase 2A migración UI auth.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { normalizeApiError } from '@/lib/api/api-error';
import { useTrack } from '@/shared/analytics';

import { AuthRecoveryConfirmRequestSchema } from '../api/contracts';
import { useRecoveryConfirmMutation } from '../api/queries';
import { RecoveryConfirmView } from './recovery-confirm-view';

type ErrorKind = 'invalid_secret' | 'generic';

interface FieldErrors {
  email?: string;
  temporary_password?: string;
  new_password?: string;
  new_password_confirm?: string;
}

export function RecoveryConfirmContainer() {
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const track = useTrack();

  const initialEmail = searchParams.get('email') ?? '';

  const [email, setEmail] = useState(initialEmail);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [serverError, setServerError] = useState<{ title: string; body: string } | undefined>();

  const mutation = useRecoveryConfirmMutation({
    onSuccess: () => {
      track('auth.password.change', {});
      router.push(ROUTES.auth.login());
      router.refresh();
    },
    onError: async (err) => {
      const apiError = await normalizeApiError(err);
      const kind: ErrorKind =
        apiError.code === 'invalid_recovery_secret' || apiError.status === 400
          ? 'invalid_secret'
          : 'generic';
      setServerError(errorCopy(kind));
    },
  });

  function handleSubmit() {
    setServerError(undefined);
    const parsed = AuthRecoveryConfirmRequestSchema.safeParse({
      email,
      temporary_password: temporaryPassword,
      new_password: newPassword,
      new_password_confirm: newPasswordConfirm,
    });
    if (!parsed.success) {
      const next: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          field === 'email' ||
          field === 'temporary_password' ||
          field === 'new_password' ||
          field === 'new_password_confirm'
        ) {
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
    <RecoveryConfirmView
      email={email}
      temporaryPassword={temporaryPassword}
      newPassword={newPassword}
      newPasswordConfirm={newPasswordConfirm}
      emailError={fieldErrors.email}
      temporaryPasswordError={fieldErrors.temporary_password}
      newPasswordError={fieldErrors.new_password}
      newPasswordConfirmError={fieldErrors.new_password_confirm}
      serverError={serverError}
      loading={mutation.isPending}
      onEmailChange={setEmail}
      onTemporaryPasswordChange={setTemporaryPassword}
      onNewPasswordChange={setNewPassword}
      onNewPasswordConfirmChange={setNewPasswordConfirm}
      onSubmit={handleSubmit}
    />
  );
}

function errorCopy(kind: ErrorKind): { title: string; body: string } {
  switch (kind) {
    case 'invalid_secret':
      return {
        title: 'Clave temporal no válida',
        body: 'La clave temporal no es correcta o ya ha caducado. Solicita una nueva.',
      };
    default:
      return {
        title: 'No hemos podido cambiar la contraseña',
        body: 'Inténtalo de nuevo en unos segundos.',
      };
  }
}
