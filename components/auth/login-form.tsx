'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  AuthLoginRequestSchema,
  type AuthLoginRequest,
  loginRequest,
} from '@/lib/api/contracts/auth.contract';
import { useAuthStore } from '@/lib/auth/store';

// CMP-R01.C01-AUTH-LoginForm — Rule 3: mock auth accepts any valid-format credentials.

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const login = useAuthStore((s) => s.login);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthLoginRequest>({
    resolver: zodResolver(AuthLoginRequestSchema),
    defaultValues: { email: '', password: '', remember: false },
  });

  async function onSubmit(values: AuthLoginRequest) {
    setSubmitting(true);
    setError(null);
    try {
      const response = await loginRequest(values);
      login(response.user.email);
      const from = searchParams.get('from') ?? '/';
      router.push(from);
      router.refresh();
    } catch {
      setError('No se pudo iniciar sesión. Comprueba tus credenciales.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="flex flex-col gap-4 rounded-xl border border-[color:var(--color-border)] bg-white p-6 shadow-sm"
      noValidate
      data-component-id="CMP-R01.C01-AUTH-LoginForm"
    >
      <label className="flex flex-col gap-1.5">
        <span className="text-[12px] font-semibold text-[color:var(--color-text)]">Email</span>
        <input
          type="email"
          autoComplete="email"
          {...register('email')}
          className="h-11 rounded-lg border border-[color:var(--color-border)] bg-white px-3.5 text-[14px] outline-none focus:border-[color:var(--color-primary)]"
          data-component-id="CMP-R01.C01-AUTH-EmailField"
        />
        {errors.email && (
          <span className="text-[11px] text-[color:var(--color-danger)]">
            Introduce un email válido.
          </span>
        )}
      </label>

      <label className="flex flex-col gap-1.5">
        <span className="text-[12px] font-semibold text-[color:var(--color-text)]">Contraseña</span>
        <input
          type="password"
          autoComplete="current-password"
          {...register('password')}
          className="h-11 rounded-lg border border-[color:var(--color-border)] bg-white px-3.5 text-[14px] outline-none focus:border-[color:var(--color-primary)]"
          data-component-id="CMP-R01.C01-AUTH-PasswordField"
        />
        {errors.password && (
          <span className="text-[11px] text-[color:var(--color-danger)]">
            La contraseña no puede estar vacía.
          </span>
        )}
      </label>

      <label className="flex items-center gap-2 text-[13px] text-[color:var(--color-text-muted)]">
        <input type="checkbox" {...register('remember')} className="h-4 w-4" />
        Recuérdame
      </label>

      {error && (
        <p
          role="alert"
          className="rounded-md bg-[rgb(255,235,235)] px-3 py-2 text-[12px] font-medium text-[color:var(--color-danger)]"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="h-11 rounded-lg bg-[color:var(--color-primary)] text-[14px] font-semibold text-white transition hover:bg-[color:var(--color-primary-deep)] disabled:opacity-60"
        data-component-id="CMP-R01.C01-AUTH-SubmitButton"
      >
        {submitting ? 'Entrando…' : 'Iniciar sesión'}
      </button>
    </form>
  );
}
