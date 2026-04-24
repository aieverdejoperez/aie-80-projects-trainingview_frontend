'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { PasswordField } from '@/components/ui/password-field';
import {
  AuthRecoveryConfirmRequestSchema,
  type AuthRecoveryConfirmRequest,
  recoveryConfirmRequest,
} from '@/lib/api/contracts/auth.contract';
import { useAuthStore } from '@/lib/auth/store';

// CMP-R01.C17-AUTH-RecoveryConfirmForm — set new password from recovery link.

type ErrorKind = 'invalid_token' | 'token_expired' | 'generic';

function errorCopy(kind: ErrorKind): { title: string; body: string } {
  switch (kind) {
    case 'invalid_token':
      return {
        title: 'Enlace no válido',
        body: 'El enlace de recuperación no es correcto. Solicita uno nuevo.',
      };
    case 'token_expired':
      return {
        title: 'Enlace caducado',
        body: 'Este enlace ya no es válido. Solicita uno nuevo desde la pantalla anterior.',
      };
    default:
      return {
        title: 'No hemos podido cambiar la contraseña',
        body: 'Inténtalo de nuevo en unos segundos.',
      };
  }
}

export function RecoveryConfirmForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const token = searchParams.get('token') ?? '';
  const [submitting, setSubmitting] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthRecoveryConfirmRequest>({
    resolver: zodResolver(AuthRecoveryConfirmRequestSchema),
    defaultValues: {
      token,
      new_password: '',
      new_password_confirm: '',
    },
  });

  async function onSubmit(values: AuthRecoveryConfirmRequest) {
    setSubmitting(true);
    setErrorKind(null);
    try {
      const response = await recoveryConfirmRequest(values);
      login(response.user.email);
      router.push('/inicio');
      router.refresh();
    } catch (error) {
      const message = (error as { message?: string })?.message ?? '';
      if (message.includes('410')) setErrorKind('token_expired');
      else if (message.includes('400')) setErrorKind('invalid_token');
      else setErrorKind('generic');
    } finally {
      setSubmitting(false);
    }
  }

  if (!token) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="danger" title="Falta el token">
          El enlace de recuperación está incompleto. Solicita uno nuevo.
        </Alert>
        <Link
          href="/recovery"
          className="text-center text-[13px] font-medium text-[color:var(--color-primary)] hover:underline"
        >
          Volver a recuperación
        </Link>
      </div>
    );
  }

  const err = errorKind && errorCopy(errorKind);

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
      data-component-id="CMP-R01.C17-AUTH-RecoveryConfirmForm"
    >
      {err && (
        <Alert tone="danger" title={err.title}>
          {err.body}
        </Alert>
      )}

      <input type="hidden" {...register('token')} />

      <FormField
        label="Nueva contraseña"
        htmlFor="new-password"
        required
        hint="Mínimo 8 caracteres."
        error={errors.new_password && 'Debe tener al menos 8 caracteres.'}
      >
        <PasswordField
          id="new-password"
          autoComplete="new-password"
          invalid={!!errors.new_password}
          {...register('new_password')}
        />
      </FormField>

      <FormField
        label="Confirma la contraseña"
        htmlFor="new-password-confirm"
        required
        error={errors.new_password_confirm && 'Las contraseñas no coinciden.'}
      >
        <PasswordField
          id="new-password-confirm"
          autoComplete="new-password"
          invalid={!!errors.new_password_confirm}
          {...register('new_password_confirm')}
        />
      </FormField>

      <Button type="submit" full disabled={submitting}>
        {submitting ? 'Guardando…' : 'Cambiar contraseña'}
      </Button>
    </form>
  );
}
