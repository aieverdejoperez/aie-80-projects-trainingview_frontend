// RecoveryConfirmView — visual puro de /recovery/confirm (paso 2: nueva contraseña).
// TV-548 — Fase 2A migración UI auth.

'use client';

import Link from 'next/link';

import { Alert, Button, Card, CardDescription, CardTitle, FormField, Text } from '@/shared/ui';

export interface RecoveryConfirmViewProps {
  email: string;
  temporaryPassword: string;
  newPassword: string;
  newPasswordConfirm: string;
  emailError?: string;
  temporaryPasswordError?: string;
  newPasswordError?: string;
  newPasswordConfirmError?: string;
  serverError?: { title: string; body: string };
  loading: boolean;
  onEmailChange: (value: string) => void;
  onTemporaryPasswordChange: (value: string) => void;
  onNewPasswordChange: (value: string) => void;
  onNewPasswordConfirmChange: (value: string) => void;
  onSubmit: () => void;
}

export function RecoveryConfirmView(props: RecoveryConfirmViewProps) {
  const {
    email,
    temporaryPassword,
    newPassword,
    newPasswordConfirm,
    emailError,
    temporaryPasswordError,
    newPasswordError,
    newPasswordConfirmError,
    serverError,
    loading,
    onEmailChange,
    onTemporaryPasswordChange,
    onNewPasswordChange,
    onNewPasswordConfirmChange,
    onSubmit,
  } = props;

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Establecer nueva contraseña</CardTitle>
      <CardDescription>
        Introduce la contraseña temporal que te hemos enviado y elige una nueva.
      </CardDescription>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="mt-6 flex flex-col gap-4"
        noValidate
        aria-busy={loading || undefined}
      >
        {serverError && (
          <Alert tone="danger" title={serverError.title}>
            {serverError.body}
          </Alert>
        )}

        <FormField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          error={emailError}
        />

        <FormField
          name="temporary_password"
          label="Contraseña temporal"
          type="password"
          autoComplete="one-time-code"
          required
          hint="Es la clave que te hemos enviado por email."
          value={temporaryPassword}
          onChange={(event) => onTemporaryPasswordChange(event.target.value)}
          error={temporaryPasswordError}
        />

        <FormField
          name="new_password"
          label="Nueva contraseña"
          type="password"
          autoComplete="new-password"
          required
          hint="Mínimo 8 caracteres."
          value={newPassword}
          onChange={(event) => onNewPasswordChange(event.target.value)}
          error={newPasswordError}
        />

        <Text size="xs" tone="muted">
          Fortaleza actual:{' '}
          <span className="font-semibold text-[var(--color-text-strong)]">
            {newPassword.length}
          </span>{' '}
          caracteres
        </Text>

        <FormField
          name="new_password_confirm"
          label="Confirma la contraseña"
          type="password"
          autoComplete="new-password"
          required
          value={newPasswordConfirm}
          onChange={(event) => onNewPasswordConfirmChange(event.target.value)}
          error={newPasswordConfirmError}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.password.change"
          loading={loading}
        >
          Cambiar contraseña
        </Button>

        <Link
          href="/recovery"
          className="text-center text-[13px] font-medium text-[var(--color-primary)] hover:underline"
        >
          Volver
        </Link>
      </form>
    </Card>
  );
}
