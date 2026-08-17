'use client';

import { useLinkIntegrationMutation } from '@/features/account/api/queries/use-integrations';
import { INTEGRATIONS_QUERY_KEY } from '@/features/account/api/queries/use-integrations';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { AutoSkeleton, Button, Card, CardBody, Text } from '@/shared/ui';
import { useQueryClient } from '@tanstack/react-query';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';

export default function IntegrationsCallbackPage() {
  const searchParams = useSearchParams();
  const router = useLocalizedRouter();
  const queryClient = useQueryClient();
  const hasAttempted = useRef(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const code = searchParams.get('code');
  const state = searchParams.get('state');
  const scope = searchParams.get('scope');

  const link = useLinkIntegrationMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INTEGRATIONS_QUERY_KEY });
      router.push('../'); // Go back to integrations list
    },
    onError: (error: Error | unknown) => {
      const msg = (error as Error)?.message || 'Error al conectar la integración';
      setErrorMsg(msg);
    },
  });

  useEffect(() => {
    if (hasAttempted.current) return;
    hasAttempted.current = true;

    const provider = searchParams.get('provider') || sessionStorage.getItem('oauth_provider');

    if (!code || !state || !provider) {
      setErrorMsg('Faltan parámetros requeridos para completar la conexión.');
      return;
    }

    link.mutate({
      provider,
      code,
      state,
      scope,
    });
  }, [code, state, scope, searchParams, link]);

  return (
    <div className="flex flex-col gap-6 max-w-md mx-auto pt-12">
      <Card>
        <CardBody className="flex flex-col items-center justify-center p-12 text-center gap-4">
          {!errorMsg ? (
            <>
              <AutoSkeleton variant="text" items={1} className="w-12 h-12 rounded-full mb-4" />
              <Text as="h3" size="lg" weight="semibold" tone="strong">
                Conectando...
              </Text>
              <Text as="p" size="sm" tone="muted">
                Estamos finalizando la conexión con el proveedor. Por favor, espera.
              </Text>
            </>
          ) : (
            <>
              <Text as="h3" size="lg" weight="semibold" tone="danger">
                Conexión fallida
              </Text>
              <Text as="p" size="sm" tone="muted">
                {errorMsg}
              </Text>
              <Button
                eventId="settings.integrations.callback.back"
                onClick={() => router.push('../')}
                className="mt-4"
              >
                Volver
              </Button>
            </>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
