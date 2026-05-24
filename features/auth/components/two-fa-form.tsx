// TwoFaForm — TOTP challenge after a login that returned requires_2fa.
// Reads challenge_token from the URL, posts the 6-digit code, and either
// completes the session or surfaces an invalid_code error.

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useTrack } from '@/shared/analytics';
import { useTypedForm } from '@/shared/forms';
import { Button, Card, CardDescription, CardTitle, FormField, Text } from '@/shared/ui';

import { Auth2faVerifyRequestSchema, twoFaVerifyRequest } from '../api/contracts';
import { setAccessToken } from '../store';

export function TwoFaForm() {
  const router = useRouter();
  const params = useSearchParams();
  const track = useTrack();
  const [error, setError] = useState<string | null>(null);

  const challengeToken = params.get('challenge') ?? '';

  const form = useTypedForm({
    schema: Auth2faVerifyRequestSchema,
    eventId: 'auth.2fa.verify',
    defaultValues: { challenge_token: challengeToken, code: '' },
    onSubmit: async (values) => {
      setError(null);
      try {
        const response = await twoFaVerifyRequest(values);
        if (response.access_token) setAccessToken(response.access_token);
        track('auth.login.success', { next: 'home', method: '2fa' });
        router.push(params.get('next') ?? '/inicio');
      } catch (err) {
        const code = (err as { error?: string })?.error;
        track('auth.login.error', {
          reason: code === 'invalid_code' ? 'invalid_credentials' : 'invalid_credentials',
        });
        setError(
          code === 'invalid_code' ? 'Código incorrecto.' : 'No se pudo verificar el código.',
        );
      }
    },
  });

  if (!challengeToken) {
    return (
      <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
        <CardTitle>Sesión caducada</CardTitle>
        <CardDescription>Inicia sesión de nuevo para continuar.</CardDescription>
      </Card>
    );
  }

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Verificación en dos pasos</CardTitle>
      <CardDescription>Introduce el código de 6 dígitos de tu app autenticadora.</CardDescription>

      <form onSubmit={form.submit} className="mt-6 flex flex-col gap-4" noValidate>
        <FormField
          {...form.register('code')}
          name="code"
          label="Código"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          required
          error={form.formState.errors.code?.message}
        />

        {error && (
          <Text size="sm" tone="danger" role="alert">
            {error}
          </Text>
        )}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.2fa.verify"
          loading={form.formState.isSubmitting}
        >
          Verificar
        </Button>
      </form>
    </Card>
  );
}
