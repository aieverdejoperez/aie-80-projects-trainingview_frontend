'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FormField } from '@/components/ui/form-field';
import { PasswordField } from '@/components/ui/password-field';
import {
  AuthRecoveryConfirmRequestSchema,
  type AuthRecoveryConfirmRequest,
  recoveryConfirmRequest,
  loginRequest,
} from '@/lib/api/contracts/auth.contract';
import { changePasswordRequest } from '@/lib/api/contracts/account.contract';
import { useAuthStore } from '@/lib/auth/store';
import { PasswordStrengthMeter } from './password-strength';

// CMP-R01.C17-AUTH-RecoveryConfirmForm — set new password from recovery flow.
//
// DOS MODOS (§2.4 SÍNTESIS — Pedro decidió: backend manda contraseña temporal por email):
//   modo `token`  → llega con ?token=… (link en email · flujo clásico)
//   modo `temp`   → llega con ?temp=true&email=… (usuario teclea la temporal recibida).
//                   Front: login con temporal → change-password real → /inicio.

type ErrorKind = 'invalid_token' | 'token_expired' | 'invalid_credentials' | 'weak' | 'mismatch' | 'generic';

function errorCopy(kind: ErrorKind): { title: string; body: string } {
  switch (kind) {
    case 'invalid_token':
      return { title: 'Enlace no válido', body: 'El enlace de recuperación no es correcto. Solicita uno nuevo.' };
    case 'token_expired':
      return { title: 'Enlace caducado', body: 'Este enlace ya no es válido. Solicita uno nuevo desde la pantalla anterior.' };
    case 'invalid_credentials':
      return { title: 'Contraseña temporal incorrecta', body: 'Comprueba el email que has recibido y vuelve a intentarlo.' };
    case 'weak':
      return { title: 'Contraseña demasiado débil', body: 'Usa al menos 8 caracteres con mayúsculas, números o símbolos.' };
    case 'mismatch':
      return { title: 'Las contraseñas no coinciden', body: 'Vuelve a escribirla en los dos campos.' };
    default:
      return { title: 'No hemos podido cambiar la contraseña', body: 'Inténtalo de nuevo en unos segundos.' };
  }
}

// ── Modo `temp` — esquema independiente: 3 campos password ───────────────
const TempFormSchema = z
  .object({
    temp_password: z.string().min(1),
    new_password: z.string().min(8).max(128),
    new_password_confirm: z.string().min(8).max(128),
  })
  .refine((d) => d.new_password === d.new_password_confirm, {
    message: 'mismatch',
    path: ['new_password_confirm'],
  });
type TempForm = z.infer<typeof TempFormSchema>;

export function RecoveryConfirmForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const token = searchParams.get('token') ?? '';
  const tempMode = searchParams.get('temp') === 'true';
  const tempEmail = searchParams.get('email') ?? '';

  if (tempMode) return <TempPasswordVariant email={tempEmail} login={login} router={router} />;

  // ── Modo `token` legacy ────────────────────────────────────────────────
  const [submitting, setSubmitting] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<AuthRecoveryConfirmRequest>({
    resolver: zodResolver(AuthRecoveryConfirmRequestSchema),
    defaultValues: { token, new_password: '', new_password_confirm: '' },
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
          leadingIcon={<Lock size={16} aria-hidden="true" />}
          {...register('new_password')}
        />
      </FormField>
      <PasswordStrengthMeter password={newPwd ?? ''} />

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
        {submitting ? 'Guardando…' : 'Cambiar contraseña'}
      </Button>
    </form>
  );
}

// ─── Variante "contraseña temporal" (§2.4 SÍNTESIS) ──────────────────────
function TempPasswordVariant({
  email,
  login,
  router,
}: {
  email: string;
  login: (e: string) => void;
  router: ReturnType<typeof useRouter>;
}) {
  const [submitting, setSubmitting] = useState(false);
  const [errorKind, setErrorKind] = useState<ErrorKind | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<TempForm>({
    resolver: zodResolver(TempFormSchema),
    defaultValues: { temp_password: '', new_password: '', new_password_confirm: '' },
  });

  async function onSubmit(values: TempForm) {
    setSubmitting(true);
    setErrorKind(null);
    try {
      // 1) Login con contraseña temporal — establece sesión efímera
      await loginRequest({ email, password: values.temp_password, remember: false });
      // 2) Cambio inmediato a la nueva contraseña
      await changePasswordRequest({
        current_password: values.temp_password,
        new_password: values.new_password,
        new_password_confirm: values.new_password_confirm,
      });
      login(email);
      router.push('/inicio');
      router.refresh();
    } catch (error) {
      const msg = (error as { message?: string })?.message ?? '';
      if (msg.includes('401')) setErrorKind('invalid_credentials');
      else if (msg.includes('400')) setErrorKind('weak');
      else setErrorKind('generic');
    } finally {
      setSubmitting(false);
    }
  }

  if (!email) {
    return (
      <div className="flex flex-col gap-4">
        <Alert tone="danger" title="Falta el email">
          No tenemos a qué cuenta vincular la contraseña temporal. Vuelve a recuperación.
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
  const newPwd = watch('new_password');

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4"
      noValidate
      data-component-id="CMP-R01.C17-AUTH-RecoveryConfirmTempForm"
    >
      <Alert tone="info" title="Hemos enviado una contraseña temporal">
        Comprueba tu email <span className="font-semibold">{email}</span>. Pega esa contraseña en
        "Contraseña temporal" y elige tu nueva contraseña.
      </Alert>

      {err && (
        <Alert tone="danger" title={err.title}>
          {err.body}
        </Alert>
      )}

      <FormField
        label="Contraseña temporal"
        htmlFor="temp-password"
        required
        hint="La que has recibido por email (caduca en pocos minutos)."
        error={errors.temp_password && 'Pega la contraseña temporal recibida.'}
      >
        <PasswordField
          id="temp-password"
          autoComplete="current-password"
          invalid={!!errors.temp_password}
          leadingIcon={<Lock size={16} aria-hidden="true" />}
          {...register('temp_password')}
        />
      </FormField>

      <FormField
        label="Nueva contraseña"
        htmlFor="new-password-temp"
        required
        hint="Mínimo 8 caracteres."
        error={errors.new_password && 'Debe tener al menos 8 caracteres.'}
      >
        <PasswordField
          id="new-password-temp"
          autoComplete="new-password"
          invalid={!!errors.new_password}
          leadingIcon={<Lock size={16} aria-hidden="true" />}
          {...register('new_password')}
        />
      </FormField>
      <PasswordStrengthMeter password={newPwd ?? ''} />

      <FormField
        label="Confirma la nueva contraseña"
        htmlFor="new-password-temp-confirm"
        required
        error={errors.new_password_confirm && 'Las contraseñas no coinciden.'}
      >
        <PasswordField
          id="new-password-temp-confirm"
          autoComplete="new-password"
          invalid={!!errors.new_password_confirm}
          leadingIcon={<Lock size={16} aria-hidden="true" />}
          {...register('new_password_confirm')}
        />
      </FormField>

      <Button type="submit" full disabled={submitting}>
        {submitting ? 'Guardando…' : 'Cambiar contraseña y entrar'}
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
