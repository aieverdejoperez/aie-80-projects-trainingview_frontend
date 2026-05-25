// RecoveryRequestView — visual puro de /recovery (paso 1: pedir email).
// TV-548 — Fase 2A migración UI auth.

'use client';

import Link from 'next/link';

import { Alert, Button, Card, CardDescription, CardTitle, FormField } from '@/shared/ui';

export interface RecoveryRequestViewProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
}

export function RecoveryRequestView(props: RecoveryRequestViewProps) {
  const { email, emailError, serverError, loading, onEmailChange, onSubmit } = props;

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Recuperar contraseña</CardTitle>
      <CardDescription>
        Te enviaremos una contraseña temporal por email para que puedas cambiarla.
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
          <Alert tone="danger" title="No hemos podido enviar el correo">
            {serverError}
          </Alert>
        )}

        <FormField
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          hint="Te enviaremos una contraseña temporal para validar el cambio."
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          error={emailError}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.password.recovery"
          loading={loading}
        >
          Enviar contraseña temporal
        </Button>

        <Link
          href="/login"
          className="text-center text-[13px] font-medium text-[var(--color-primary)] hover:underline"
        >
          Volver a iniciar sesión
        </Link>
      </form>
    </Card>
  );
}
