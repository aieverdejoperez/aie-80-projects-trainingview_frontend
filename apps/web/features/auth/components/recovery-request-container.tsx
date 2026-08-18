'use client';

// RecoveryRequestContainer — wiring de /recovery (paso único: pedir email).
// TV-548 — Fase 2A migración UI auth.
//
// El flujo nuevo manda un enlace-con-token por email (/auth/recovery/verify/[token]).
// Al enviar la solicitud no se navega: se muestra una confirmación anti-enum
// (mismo mensaje exista o no la cuenta).

import { useState } from 'react';

import { useTrack } from '@/shared/analytics';

import { AuthRecoveryRequestSchema } from '../api/contracts';
import { useRecoveryRequestMutation } from '../api/queries';
import { RecoveryRequestView } from './recovery-request-view';

export function RecoveryRequestContainer() {
  const track = useTrack();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);

  const mutation = useRecoveryRequestMutation({
    onSuccess: () => {
      // Anti-enum: backend siempre 200; mostramos la confirmación sin revelar
      // si el correo existe. El enlace de recuperación viaja por email.
      track('auth.password.recovery', {});
      setSent(true);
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
      sent={sent}
      onEmailChange={setEmail}
      onSubmit={handleSubmit}
    />
  );
}
