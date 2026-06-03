'use client';

// RecoveryRequestContainer — wiring de /recovery (paso 1).
// TV-548 — Fase 2A migración UI auth.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { useState } from 'react';

import { useTrack } from '@/shared/analytics';

import { AuthRecoveryRequestSchema } from '../api/contracts';
import { useRecoveryRequestMutation } from '../api/queries';
import { RecoveryRequestView } from './recovery-request-view';

export function RecoveryRequestContainer() {
  const router = useLocalizedRouter();
  const track = useTrack();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | undefined>();

  const mutation = useRecoveryRequestMutation({
    onSuccess: (_data, vars) => {
      // Anti-enum: backend siempre 200; redirige siempre a confirm con email en query
      // para pre-rellenar el form de paso 2.
      track('auth.password.recovery', {});
      router.push(`${ROUTES.auth.recovery.confirm()}?email=${encodeURIComponent(vars.email)}`);
    },
    onError: () => {
      setServerError('No hemos podido procesar la solicitud. Inténtalo de nuevo.');
    },
  });

  function handleSubmit() {
    setServerError(undefined);
    const parsed = AuthRecoveryRequestSchema.safeParse({ email });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path[0] === 'email');
      setEmailError(issue?.message ?? 'Email inválido.');
      return;
    }
    setEmailError(undefined);
    mutation.mutate(parsed.data);
  }

  return (
    <RecoveryRequestView
      email={email}
      emailError={emailError}
      serverError={serverError}
      loading={mutation.isPending}
      onEmailChange={setEmail}
      onSubmit={handleSubmit}
    />
  );
}
