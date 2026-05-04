'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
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

// CMP-R01.C16-AUTH-RecoveryRequestForm - anti-enumeration compliant.

export function RecoveryRequestForm() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthRecoveryRequest>({
    resolver: zodResolver(AuthRecoveryRequestSchema),
    defaultValues: { email: '' },
  });

  async function onSubmit(values: AuthRecoveryRequest) {
    setSubmitting(true);
    setErrorMessage(null);
    try {
      await recoveryRequestRequest(values);
      router.push(`/recovery/confirm?email=${encodeURIComponent(values.email)}`);
      router.refresh();
    } catch {
      setErrorMessage('No hemos podido procesar la solicitud. Intentalo de nuevo.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
      data-component-id="CMP-R01.C16-AUTH-RecoveryRequestForm"
    >
      {errorMessage && (
        <Alert tone="danger" title="No hemos podido enviar el correo">
          {errorMessage}
        </Alert>
      )}

      <FormField
        label="Email"
        htmlFor="rec-email"
        required
        hint="Te enviaremos una contraseña temporal para validar el cambio."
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
        {submitting ? 'Enviando...' : 'Enviar contraseña temporal'}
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
