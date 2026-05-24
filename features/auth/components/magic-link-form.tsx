// MagicLinkForm — request a magic-link email.
// Anti-enumeration: same response regardless of email existence; UI shows a
// generic "check your inbox" confirmation either way.

'use client';

import { useState } from 'react';

import { useTrack } from '@/shared/analytics';
import { useTypedForm } from '@/shared/forms';
import { Button, Card, CardDescription, CardTitle, FormField, Text } from '@/shared/ui';

import { AuthMagicLinkRequestSchema, magicLinkRequest } from '../api/contracts';

export function MagicLinkForm() {
  const track = useTrack();
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState<number | null>(null);

  const form = useTypedForm({
    schema: AuthMagicLinkRequestSchema,
    eventId: 'auth.magic_link.send',
    defaultValues: { email: '' },
    onSubmit: async (values) => {
      const response = await magicLinkRequest(values);
      setSent(true);
      setCooldown(response.cooldown_seconds);
      track('auth.login.success', { method: 'magic_link' });
    },
  });

  if (sent) {
    return (
      <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
        <CardTitle>Revisa tu email</CardTitle>
        <CardDescription>
          Si la cuenta existe, te hemos enviado un enlace para acceder. El enlace caduca en 15
          minutos.
        </CardDescription>
        {cooldown !== null && (
          <Text size="xs" tone="faint" className="mt-4">
            Podrás reenviar el enlace en {cooldown}s.
          </Text>
        )}
      </Card>
    );
  }

  return (
    <Card padding="lg" elevation="md" radius="xl" className="w-full max-w-md">
      <CardTitle>Acceder con enlace</CardTitle>
      <CardDescription>Te enviaremos un enlace de un solo uso a tu email.</CardDescription>

      <form onSubmit={form.submit} className="mt-6 flex flex-col gap-4" noValidate>
        <FormField
          {...form.register('email')}
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          error={form.formState.errors.email?.message}
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          eventId="auth.magic_link.send"
          loading={form.formState.isSubmitting}
        >
          Enviar enlace
        </Button>
      </form>
    </Card>
  );
}
