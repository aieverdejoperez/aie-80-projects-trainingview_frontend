'use client';

// clients-container.tsx — wiring de business/clients (cartera del coach).
// Cablea useBusinessClientsQuery y renderiza <ClientsView/>. El filtro por paso del
// ciclo de vida, el buscador y el orden son estado de PRESENTACIÓN y viven en el view:
// no disparan peticiones, sólo recortan lo que ya está en memoria.

import type { BusinessClient } from '../api/contracts/business-clients.contract';
import { useBusinessClientsQuery } from '../api/queries';
import { ClientsView } from './clients-view';

export function ClientsContainer() {
  const { data, isPending, isError } = useBusinessClientsQuery();

  const handleOpen = (_client: BusinessClient) => {
    // El detalle de cliente aún no tiene ruta dedicada en el registro de rutas
    // (lib/routes/config.ts). La analítica (business.clients.open) ya la emite el
    // <Button> del view.
  };

  const handleCreate = () => {
    // El alta de cliente aún no tiene pantalla propia. La analítica
    // (business.clients.new) ya la emite el <Button> del view.
  };

  return (
    <ClientsView
      clients={data?.clients ?? []}
      summary={data?.summary ?? null}
      currency={data?.currency ?? 'EUR'}
      loading={isPending}
      error={isError}
      onOpen={handleOpen}
      onCreate={handleCreate}
    />
  );
}
