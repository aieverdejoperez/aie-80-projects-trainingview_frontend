'use client';

// integrations-container.tsx — wiring de settings/integrations. Cablea
// useIntegrationsQuery + connect (OAuth start) / disconnect mutations.
// Renderiza <IntegrationsView/>.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { Integration } from '../api/contracts/integrations.contract';
import {
  INTEGRATIONS_QUERY_KEY,
  useConnectIntegrationMutation,
  useDisconnectIntegrationMutation,
  useIntegrationsQuery,
} from '../api/queries';
import { IntegrationsView } from './integrations-view';

export function IntegrationsContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useIntegrationsQuery();
  const [pendingProvider, setPendingProvider] = useState<string | null>(null);

  const connect = useConnectIntegrationMutation({
    onSuccess: (res) => {
      // El handshake real navega al proveedor; en mock la URL vuelve a settings.
      if (res.redirect_url) window.location.assign(res.redirect_url);
    },
  });
  const disconnect = useDisconnectIntegrationMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: INTEGRATIONS_QUERY_KEY });
    },
  });

  const handleConnect = (integration: Integration) => {
    setPendingProvider(integration.provider);
    connect.mutate(integration.provider, {
      onSettled: () => setPendingProvider(null),
    });
  };
  const handleDisconnect = (integration: Integration) => {
    setPendingProvider(integration.provider);
    disconnect.mutate(integration.provider, {
      onSettled: () => setPendingProvider(null),
    });
  };

  return (
    <IntegrationsView
      integrations={data?.integrations ?? []}
      loading={isPending}
      error={isError}
      pendingProvider={pendingProvider}
      onConnect={handleConnect}
      onDisconnect={handleDisconnect}
    />
  );
}
