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
        <Alert tone="success" title="Si el email existe, recibirás un enlace">
          Hemos enviado instrucciones para restablecer la contraseña a{' '}
          <span className="font-semibold">{getValues('email')}</span>. Revisa tu bandeja de entrada
          y el spam.
        </Alert>
        <Button
          variant="secondary"
          full
          disabled={cooldown > 0 || submitting}
          onClick={() => onSubmit(getValues())}
        >
          {cooldown > 0 ? `Reenviar en ${cooldown}s` : 'Reenviar enlace'}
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
        hint="Te enviaremos un enlace para restablecer tu contraseña."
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
        {submitting ? 'Enviando…' : 'Enviar enlace de recuperación'}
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
