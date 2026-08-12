'use client';

// MagicLinkContainer — wiring del flujo magic-link.
//
// Gestiona estado local (email, sent, cooldown), validación Zod, mutación
// (TanStack Query via useMagicLinkMutation), side effects (tracking, cooldown
// timer) y delega presentación a `MagicLinkView`.
//
// TV-547 — Fase 2A migración UI auth.

import { useEffect, useRef, useState } from 'react';

import { useTrack } from '@/shared/analytics';

import { AuthMagicLinkRequestSchema } from '../api/contracts';
import { useMagicLinkMutation } from '../api/queries';
import { MagicLinkView } from './magic-link-view';

export function MagicLinkContainer() {
  const track = useTrack();

  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();
  const [serverError, setServerError] = useState<string | undefined>();
  const [sent, setSent] = useState(false);
  const [sentToEmail, setSentToEmail] = useState('');
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const cooldownTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
    };
  }, []);

  const mutation = useMagicLinkMutation({
    onSuccess: (response) => {
      setSent(true);
      setSentToEmail(email);
      track('auth.magic_link.success', {
        cooldown_seconds: response.cooldown_seconds,
      });
      startCooldown(response.cooldown_seconds);
    },
    onError: (err) => {
      track('auth.magic_link.error', {});
      const message = humanError(err);
      setServerError(message);
    },
  });

  function startCooldown(seconds: number) {
    if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
    setCooldownSeconds(seconds);
    cooldownTimerRef.current = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          if (cooldownTimerRef.current) clearInterval(cooldownTimerRef.current);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }

  function handleSubmit() {
    setServerError(undefined);
    const parsed = AuthMagicLinkRequestSchema.safeParse({ email });
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path[0] === 'email');
      setEmailError(issue?.message ?? 'Email inválido.');
      return;
    }
    setEmailError(undefined);
    mutation.mutate(parsed.data);
  }

  function handleResend() {
    if (cooldownSeconds > 0) return;
    mutation.mutate({ email });
  }

  return (
    <MagicLinkView
      email={email}
      emailError={emailError}
      serverError={serverError}
      loading={mutation.isPending}
      sent={sent}
      cooldownSeconds={cooldownSeconds}
      sentToEmail={sentToEmail}
      onEmailChange={setEmail}
      onSubmit={handleSubmit}
      onResend={handleResend}
    />
  );
}

function humanError(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err) {
    const message = (err as { message?: string }).message;
    if (typeof message === 'string' && message.length > 0) return message;
  }
  return 'No hemos podido enviar el enlace. Inténtalo de nuevo.';
}
