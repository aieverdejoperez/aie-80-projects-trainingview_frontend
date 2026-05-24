'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { Input } from '@/components/ui/input';
import { PasswordField } from '@/components/ui/password-field';
import {
  type AuthRecoveryConfirmRequest,
  AuthRecoveryConfirmRequestSchema,
  recoveryConfirmRequest,
} from '@/features/auth/api/contracts';
import { normalizeApiError } from '@/lib/api/api-error';
import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';

// CMP-R01.C17-AUTH-RecoveryConfirmForm - set new password using temporary credential.

type ErrorKind = 'invalid_secret' | 'generic';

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

export function RecoveryConfirmForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get('email') ?? '';
  const [submitting, setSubmitting] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<AuthRecoveryConfirmRequest>({
    resolver: zodResolver(AuthRecoveryConfirmRequestSchema),
    defaultValues: {
      email,
      temporary_password: '',
      new_password: '',
      new_password_confirm: '',
    },
  });

  async function onSubmit(values: AuthRecoveryConfirmRequest) {
    setSubmitting(true);
    setErrorKind(null);
    try {
      await recoveryConfirmRequest(values);
      router.push('/login');
      router.refresh();
    } catch (error) {
      const apiError = await normalizeApiError(error);
      if (apiError.code === 'invalid_recovery_secret' || apiError.status === 400) {
        setErrorKind('invalid_secret');
      } else {
        setErrorKind('generic');
      }
    } finally {
      setSubmitting(false);
    }
  }

  const err = errorKind && errorCopy(errorKind);
  const newPwd = watch('new_password');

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

      <FormField
        label="Email"
        htmlFor="recovery-email"
        required
        error={errors.email && 'Introduce un email válido.'}
      >
        <Input
          id="recovery-email"
          type="email"
          autoComplete="email"
          invalid={!!errors.email}
          {...register('email')}
        />
      </FormField>

      <FormField
        label="Contraseña temporal"
        htmlFor="temporary-password"
        required
        hint="Es la clave que te hemos enviado por email."
        error={errors.temporary_password && 'Introduce la clave temporal.'}
      >
        <PasswordField
          id="temporary-password"
          autoComplete="one-time-code"
          invalid={!!errors.temporary_password}
          {...register('temporary_password')}
        />
      </FormField>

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
          leadingIcon={<Lock size={16} aria-hidden="true" />}
          {...register('new_password')}
        />
      </FormField>

      <div className="text-[12px] text-[color:var(--color-text-muted)]">
        Fortaleza actual:{' '}
        <span className="font-semibold text-[color:var(--color-text-strong)]">{newPwd.length}</span>{' '}
        caracteres
      </div>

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
          leadingIcon={<Lock size={16} aria-hidden="true" />}
          {...register('new_password_confirm')}
        />
      </FormField>

      <Button type="submit" full disabled={submitting}>
        {submitting ? 'Guardando...' : 'Cambiar contraseña'}
      </Button>

      <Link
        href="/recovery"
        className="text-center text-[13px] font-medium text-[color:var(--color-primary)] hover:underline"
      >
        Volver
      </Link>
    </form>
  );
}
