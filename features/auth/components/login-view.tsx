// LoginView — presentación pura del flujo de login.
//
// Recibe valores de formulario, errores y handlers desde `login-container.tsx`.
// NO importa de `api/` (regla B8 en `scripts/audit-boundaries.mjs`, TV-530).
// Este archivo es el único que el re-export desde Figma puede tocar cuando se
// rediseña la pantalla de login.
//
// Parte del piloto TV-531 del refactor TV-526 (split view/container).

'use client';

import Link from 'next/link';

import {
  Button,
  Card,
  CardDescription,
  CardTitle,
  Checkbox,
  FormField,
  Label,
  Text,
} from '@/shared/ui';

export type SsoProvider = 'google' | 'apple' | 'microsoft';

export interface LoginViewProps {
  email: string;
  password: string;
  remember: boolean;
  emailError?: string;
  passwordError?: string;
  serverError?: string;
  loading: boolean;
  onEmailChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onRememberChange: (value: boolean) => void;
  onSubmit: () => void;
  onSsoClick: (provider: SsoProvider) => void;
}

const SSO_PROVIDERS = ['google', 'apple', 'microsoft'] as const satisfies readonly SsoProvider[];

export function LoginView(props: LoginViewProps) {
  const {
    email,
    password,
    remember,
    emailError,
    passwordError,
    serverError,
    loading,
    onEmailChange,
    onPasswordChange,
    onRememberChange,
    onSubmit,
    onSsoClick,
  } = props;

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Iniciar sesión</CardTitle>
      <CardDescription>Accede a tu cuenta de TrainingView.</CardDescription>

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
          value={email}
          onChange={(event) => onEmailChange(event.target.value)}
          error={emailError}
        />
        <FormField
          name="password"
          label="Contraseña"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => onPasswordChange(event.target.value)}
          error={passwordError}
        />

        <div className="flex items-center gap-2">
          <Checkbox
            id="login-remember"
            checked={remember}
            onChange={(event) => onRememberChange(event.target.checked)}
          />
          <Label htmlFor="login-remember" className="cursor-pointer font-normal">
            Recordarme durante 90 días
          </Label>
        </div>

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
          eventId="auth.login.submit"
          eventProps={{ method: 'password' }}
          loading={loading}
        >
          Acceder
        </Button>

        <div className="flex items-center justify-between">
          <Link
            href="/recovery"
            className="text-sm text-[var(--color-primary)] underline-offset-4 hover:underline"
          >
            ¿Olvidaste tu contraseña?
          </Link>
          <Link
            href="/register"
            className="text-sm text-[var(--color-text-muted)] hover:text-[var(--color-text)]"
          >
            Crear cuenta
          </Link>
        </div>
      </form>

      <SsoBlock onSsoClick={onSsoClick} />
    </Card>
  );
}

function SsoBlock({ onSsoClick }: { onSsoClick: (provider: SsoProvider) => void }) {
  return (
    <div className="mt-6 flex flex-col gap-2">
      <Text size="xs" tone="faint" align="center">
        o continúa con
      </Text>
      <div className="grid grid-cols-3 gap-2">
        {SSO_PROVIDERS.map((provider) => (
          <Button
            key={provider}
            variant="secondary"
            size="md"
            eventId="auth.sso.start"
            eventProps={{ provider }}
            onClick={() => onSsoClick(provider)}
          >
            {provider}
          </Button>
        ))}
      </div>
    </div>
  );
}
