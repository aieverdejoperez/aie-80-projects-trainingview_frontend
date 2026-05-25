// TwoFaRecoveryView — presentación pura del flujo /login/2fa/recovery.
//
// Form para introducir un código de respaldo (single-use) cuando el usuario no
// tiene acceso al autenticador TOTP. Recibe valores + handlers desde el container.
// NO importa `api/` (regla B8).
//
// Parte de TV-172 — Fase 2A migración UI auth.

'use client';

import Link from 'next/link';

import { Alert, Button, Card, CardDescription, CardTitle, FormField, Text } from '@/shared/ui';

export interface TwoFaRecoveryViewProps {
  code: string;
  codeError?: string;
  serverError?: { title: string; body: string };
  loading: boolean;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
}

export function TwoFaRecoveryView(props: TwoFaRecoveryViewProps) {
  const { code, codeError, serverError, loading, onCodeChange, onSubmit } = props;

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Código de recuperación</CardTitle>
      <CardDescription>
        Usa uno de los códigos de respaldo que guardaste al activar la verificación en dos pasos.
        Cada código es de un solo uso.
      </CardDescription>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        className="mt-6 flex flex-col gap-4"
        noValidate
        aria-busy={loading || undefined}
        data-component-id="CMP-R01.C04-AUTH-TwoFaRecoveryForm"
      >
        {serverError && (
          <Alert tone="danger" title={serverError.title}>
            {serverError.body}
          </Alert>
        )}

        <FormField
          name="recovery_code"
          label="Código de respaldo"
          autoComplete="one-time-code"
          autoCapitalize="characters"
          required
          hint="Suele tener 8 o más caracteres alfanuméricos."
          value={code}
          onChange={(event) => onCodeChange(event.target.value)}
          error={codeError}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.2fa.recovery"
          loading={loading}
          disabled={code.length < 8}
        >
          Verificar código
        </Button>

        <Text size="xs" tone="muted" align="center">
          ¿No encuentras tus códigos? Contacta con soporte para restablecer el acceso.
        </Text>

        <Link
          href="/login/2fa"
          className="text-center text-[13px] font-medium text-[var(--color-primary)] hover:underline"
        >
          Volver al código del autenticador
        </Link>
      </form>
    </Card>
  );
}
