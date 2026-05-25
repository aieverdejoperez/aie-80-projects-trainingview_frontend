// TwoFaView — presentación pura del formulario 2FA TOTP.
//
// Recibe valores + handlers desde `two-fa-container.tsx`. NO importa `api/`
// (regla B8). Único archivo que un re-export desde Figma puede tocar al rediseñar.
//
// Parte de TV-170 — Fase 2A migración UI auth.

'use client';

import Link from 'next/link';

import { Alert, Button, Card, CardDescription, CardTitle, OtpInput, Text } from '@/shared/ui';

export interface TwoFaViewProps {
  code: string;
  errorTitle?: string;
  errorBody?: string;
  attemptsLeft: number | null;
  loading: boolean;
  onCodeChange: (value: string) => void;
  onSubmit: () => void;
  onComplete?: (value: string) => void;
}

export function TwoFaView(props: TwoFaViewProps) {
  const { code, errorTitle, errorBody, attemptsLeft, loading, onCodeChange, onSubmit, onComplete } =
    props;

  const hasError = Boolean(errorTitle);

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Verificación en dos pasos</CardTitle>
      <CardDescription>Introduce el código de tu app de autenticación.</CardDescription>

      <div
        className="mt-6 flex flex-col gap-5"
        data-component-id="CMP-R01.C04-AUTH-TwoFaForm"
        aria-busy={loading || undefined}
      >
        {hasError && (
          <Alert tone="danger" title={errorTitle ?? 'Verificación fallida'}>
            {errorBody}
            {attemptsLeft !== null && attemptsLeft > 0 && (
              <>
                <br />
                Te quedan {attemptsLeft} intentos antes del bloqueo.
              </>
            )}
          </Alert>
        )}

        <div className="flex flex-col items-center gap-3">
          <OtpInput
            value={code}
            onChange={onCodeChange}
            onComplete={onComplete}
            autoFocus
            invalid={hasError}
            disabled={loading}
            aria-describedby="otp-hint"
          />
          <Text id="otp-hint" size="xs" tone="muted">
            Introduce el código de 6 dígitos de tu app de autenticación.
          </Text>
        </div>

        <Button
          type="button"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.2fa.verify"
          loading={loading}
          disabled={code.length !== 6}
          onClick={onSubmit}
        >
          Verificar código
        </Button>

        <div className="flex flex-col gap-1 text-center text-[13px]">
          <Link
            href="/login/2fa/recovery"
            className="font-medium text-[var(--color-primary)] hover:underline"
          >
            Usar código de recuperación
          </Link>
          <Link href="/login" className="text-[var(--color-text-muted)] hover:underline">
            Cancelar
          </Link>
        </div>
      </div>
    </Card>
  );
}
