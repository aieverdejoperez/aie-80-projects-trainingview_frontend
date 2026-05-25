// MagicLinkView — presentación pura del flujo magic-link.
//
// Recibe valores + handlers desde `magic-link-container.tsx`. NO importa `api/`
// (regla B8). Único archivo que un re-export desde Figma puede tocar al rediseñar.
//
// Parte de TV-547 — Fase 2A migración UI auth.

'use client';

import Link from 'next/link';

import { Alert, Button, Card, CardDescription, CardTitle, FormField, Text } from '@/shared/ui';

export interface MagicLinkViewProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  sent: boolean;
  cooldownSeconds: number;
  sentToEmail: string;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
  onResend: () => void;
}

export function MagicLinkView(props: MagicLinkViewProps) {
  const {
    email,
    emailError,
    serverError,
    loading,
    sent,
    cooldownSeconds,
    sentToEmail,
    onEmailChange,
    onSubmit,
    onResend,
  } = props;

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Acceso con enlace mágico</CardTitle>
      <CardDescription>Te enviaremos un enlace de un solo uso a tu email.</CardDescription>

      {sent ? (
        <SentState
          sentToEmail={sentToEmail}
          cooldownSeconds={cooldownSeconds}
          loading={loading}
          onResend={onResend}
        />
      ) : (
        <FormState
          email={email}
          emailError={emailError}
          serverError={serverError}
          loading={loading}
          onEmailChange={onEmailChange}
          onSubmit={onSubmit}
        />
      )}
    </Card>
  );
}

interface FormStateProps {
  email: string;
  emailError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onSubmit: () => void;
}

function FormState(props: FormStateProps) {
  const { email, emailError, serverError, loading, onEmailChange, onSubmit } = props;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
      className="mt-6 flex flex-col gap-4"
      noValidate
      aria-busy={loading || undefined}
    >
      <FormField
        name="email"
        label="Email"
        type="email"
        autoComplete="email"
        required
        hint="Te enviaremos un enlace de acceso a este correo."
        value={email}
        onChange={(event) => onEmailChange(event.target.value)}
        error={emailError}
      />

      {serverError && (
        <Text size="sm" tone="danger" role="alert">
          {serverError}
        </Text>
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        eventId="auth.magic_link.send"
        loading={loading}
      >
        Enviar enlace
      </Button>

      <Link
        href="/login"
        className="text-center text-[13px] font-medium text-[var(--color-primary)] hover:underline"
      >
        Volver a iniciar sesión
      </Link>
    </form>
  );
}

interface SentStateProps {
  sentToEmail: string;
  cooldownSeconds: number;
  loading: boolean;
  onResend: () => void;
}

function SentState(props: SentStateProps) {
  const { sentToEmail, cooldownSeconds, loading, onResend } = props;

  return (
    <div className="mt-6 flex flex-col gap-4" data-component-id="CMP-R01.C03-AUTH-MagicLinkSent">
      <Alert tone="success" title="Enlace enviado">
        Si <span className="font-semibold">{sentToEmail}</span> está registrado, recibirás un enlace
        de acceso válido durante 15 minutos.
      </Alert>
      <Button
        variant="secondary"
        size="lg"
        fullWidth
        onClick={onResend}
        disabled={cooldownSeconds > 0 || loading}
        eventId="auth.magic_link.resend"
      >
        {cooldownSeconds > 0 ? `Reenviar en ${cooldownSeconds}s` : 'Reenviar enlace'}
      </Button>
      <Link
        href="/login"
        className="text-center text-[13px] font-medium text-[var(--color-primary)] hover:underline"
      >
        Volver a iniciar sesión con contraseña
      </Link>
    </div>
  );
}
