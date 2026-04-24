'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import {
  AuthMagicLinkRequestSchema,
  type AuthMagicLinkRequest,
  magicLinkRequest,
} from '@/lib/api/contracts/auth.contract';

// CMP-R01.C03-AUTH-MagicLinkForm — solicits magic link + shows "sent" state.

export function MagicLinkForm() {
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<AuthMagicLinkRequest>({
    resolver: zodResolver(AuthMagicLinkRequestSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: AuthMagicLinkRequest) {
    setSubmitting(true);
    try {
      const response = await magicLinkRequest(values);
      setSent(true);
      setCooldown(response.cooldown_seconds);
      startCooldown(response.cooldown_seconds);
    } finally {
      setSubmitting(false);
    }
  }

  function startCooldown(seconds: number) {
    let remaining = seconds;
    const tick = setInterval(() => {
      remaining -= 1;
      setCooldown(remaining);
      if (remaining <= 0) clearInterval(tick);
    }, 1000);
  }

  async function handleResend() {
    const values = getValues();
    if (cooldown > 0) return;
    await onSubmit(values);
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4" data-component-id="CMP-R01.C03-AUTH-MagicLinkSent">
        <Alert tone="success" title="Enlace enviado">
          Si <span className="font-semibold">{getValues('email')}</span> está registrado, recibirás
          un enlace de acceso válido durante 15 minutos.
        </Alert>
        <Button
          variant="secondary"
          onClick={handleResend}
          disabled={cooldown > 0 || submitting}
          full
        >
          {cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Reenviar enlace'}
        </Button>
        <Link
          href="/login"
          className="text-center text-[13px] font-medium text-[color:var(--color-primary)] hover:underline"
        >
          Volver a iniciar sesión con contraseña
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
      data-component-id="CMP-R01.C03-AUTH-MagicLinkForm"
    >
      <FormField
        label="Email"
        htmlFor="magic-email"
        required
        hint="Te enviaremos un enlace de acceso a este correo."
        error={errors.email && 'Introduce un email válido.'}
      >
        <Input
          id="magic-email"
          type="email"
          autoComplete="email"
          invalid={!!errors.email}
          {...register('email')}
        />
      </FormField>

      <Button type="submit" full disabled={submitting}>
        {submitting ? 'Enviando…' : 'Enviar enlace'}
      </Button>

      <Link
        href="/login"
        className="text-center text-[13px] font-medium text-[color:var(--color-primary)] hover:underline"
      >
        Volver
      </Link>
    </form>
  );
}
