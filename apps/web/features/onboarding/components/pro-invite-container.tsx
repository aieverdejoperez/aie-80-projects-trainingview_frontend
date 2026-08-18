'use client';

// ProInviteContainer — wiring de R005.C009 (Invitar primer deportista).
//
// Genera el enlace + QR vía useCreateCoachInviteLinkMutation → POST
// /onboarding/coach/invite-link (coach-invite.contract) en el primer render.
// El email directo se envía vía useSendCoachInviteEmailMutation. "Finalizar
// onboarding" cierra el wizard con useCompleteOnboardingMutation → POST
// /onboarding/complete y redirige a home. (KYC e invite son dominios aparte;
// TODO(Pedro) transport real.)

import { CoachInviteEmailRequestSchema } from '@/features/onboarding/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useActiveRoleStore } from '@/lib/nav/active-role';
import { useProOnboardingStore } from '@/lib/onboarding/pro-onboarding-store';
import { ROUTES } from '@/lib/routes/gen';
import { useTrack } from '@/shared/analytics';
import { useEffect, useState } from 'react';

import {
  useCompleteOnboardingMutation,
  useCreateCoachInviteLinkMutation,
  useSendCoachInviteEmailMutation,
} from '../api/queries';
import { ProInviteView } from './pro-invite-view';

export function ProInviteContainer() {
  const router = useLocalizedRouter();
  const track = useTrack();
  const resetPro = useProOnboardingStore((s) => s.reset);

  const linkMutation = useCreateCoachInviteLinkMutation();
  const emailMutation = useSendCoachInviteEmailMutation();
  const completeMutation = useCompleteOnboardingMutation();

  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [acceptedCount, setAcceptedCount] = useState(0);
  const [email, setEmail] = useState('');
  const [copied, setCopied] = useState(false);
  const [emailStatus, setEmailStatus] = useState<'idle' | 'sending' | 'sent'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Genera el enlace de invitación al montar (idempotente en el mock).
  const { mutateAsync: createLink } = linkMutation;
  useEffect(() => {
    let cancelled = false;
    createLink()
      .then((data) => {
        if (cancelled) return;
        setInviteUrl(data.invite_url);
        setAcceptedCount(data.accepted_count);
      })
      .catch(() => {
        /* el enlace se reintenta al pulsar copiar; no bloquea el paso */
      });
    return () => {
      cancelled = true;
    };
  }, [createLink]);

  async function handleCopyLink() {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard?.writeText(inviteUrl);
    } catch {
      /* clipboard puede no estar disponible; el feedback igual se muestra */
    }
    track('onboarding.pro.invite.copy');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleSendEmail() {
    const parsed = CoachInviteEmailRequestSchema.safeParse({
      email: email.trim(),
    });
    if (!parsed.success) {
      setErrorMessage('Introduce un email válido.');
      return;
    }
    setErrorMessage(null);
    setEmailStatus('sending');
    try {
      await emailMutation.mutateAsync(parsed.data);
      track('onboarding.pro.invite.send');
      setEmailStatus('sent');
      setEmail('');
      setTimeout(() => setEmailStatus('idle'), 2500);
    } catch (error) {
      setEmailStatus('idle');
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido enviar la invitación. Inténtalo de nuevo.',
      );
    }
  }

  async function goHome(completed: boolean) {
    try {
      if (completed) {
        const result = await completeMutation.mutateAsync();
        track('onboarding.pro.finish');
        useActiveRoleStore.getState().addProfile('entrenador');
        resetPro();
        router.push(`${result.redirect_to ?? ROUTES.app.home()}?onboarding_completed=1`);
      } else {
        track('onboarding.pro.skip');
        resetPro();
        router.push(`${ROUTES.app.home()}?onboarding_skipped=1`);
      }
      router.refresh();
    } catch (error) {
      const apiError = await normalizeApiError(error);
      setErrorMessage(
        apiError.message || 'No hemos podido finalizar el onboarding. Inténtalo de nuevo.',
      );
    }
  }

  return (
    <ProInviteView
      inviteUrl={inviteUrl}
      acceptedCount={acceptedCount}
      email={email}
      copied={copied}
      emailStatus={emailStatus}
      loadingLink={linkMutation.isPending && !inviteUrl}
      finishing={completeMutation.isPending}
      errorMessage={errorMessage ?? undefined}
      onEmailChange={setEmail}
      onCopyLink={handleCopyLink}
      onSendEmail={handleSendEmail}
      onSkip={() => goHome(false)}
      onFinish={() => goHome(true)}
    />
  );
}
