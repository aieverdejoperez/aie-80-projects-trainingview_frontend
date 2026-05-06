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
  AuthRecoveryRequestSchema,
  type AuthRecoveryRequest,
  recoveryRequestRequest,
} from '@/lib/api/contracts/auth.contract';

// CMP-R01.C16-AUTH-RecoveryRequestForm — anti-enumeration compliant.

export function RecoveryRequestForm() {
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<AuthRecoveryRequest>({
    resolver: zodResolver(AuthRecoveryRequestSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: AuthRecoveryRequest) {
    setSubmitting(true);
    try {
      const response = await recoveryRequestRequest(values);
      setSent(true);
      setCooldown(response.cooldown_seconds);
      const tick = setInterval(() => {
        setCooldown((prev) => {
          if (prev <= 1) {
            clearInterval(tick);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } finally {
      setSubmitting(false);
    }
  }

  if (sent) {
    return (
      <div className="flex flex-col gap-4" data-component-id="CMP-R01.C16-AUTH-RecoverySent">
        <Alert tone="success" title="Si el email existe, recibirás una contraseña temporal">
          Hemos enviado una contraseña temporal a{' '}
          <span className="font-semibold">{getValues('email')}</span>. Cuando la tengas, pulsa
          "Tengo mi contraseña temporal" y elige una nueva (la temporal caduca en pocos minutos).
        </Alert>
        <Link
          href={`/recovery/confirm?temp=true&email=${encodeURIComponent(getValues('email'))}`}
          className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-[color:var(--color-primary)] text-[14px] font-semibold text-white shadow-[var(--shadow-cta)] hover:bg-[color:var(--color-primary-deep)]"
        >
          Tengo mi contraseña temporal →
        </Link>
        <Button
          variant="secondary"
          full
          disabled={cooldown > 0 || submitting}
          onClick={() => onSubmit(getValues())}
        >
          {cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Reenviar contraseña temporal'}
        </Button>
        <Link
          href="/login"
          className="text-center text-[13px] font-medium text-[color:var(--color-primary)] hover:underline"
        >
          Volver a iniciar sesión
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
      data-component-id="CMP-R01.C16-AUTH-RecoveryRequestForm"
    >
      <FormField
        label="Email"
        htmlFor="rec-email"
        required
        hint="Te enviaremos una contraseña temporal para restablecer tu acceso."
        error={errors.email && 'Introduce un email válido.'}
      >
        <Input
          id="rec-email"
          type="email"
          autoComplete="email"
          invalid={!!errors.email}
          {...register('email')}
        />
      </FormField>

      <Button type="submit" full disabled={submitting}>
        {submitting ? 'Enviando…' : 'Enviarme contraseña temporal'}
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
