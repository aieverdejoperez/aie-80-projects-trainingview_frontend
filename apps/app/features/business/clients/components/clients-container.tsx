'use client';

// clients-container.tsx — wiring de business/clients. Cablea useBusinessClientsQuery
// y renderiza <ClientsView/>. La acción "Abrir" emite su analítica vía el Button del
// view; el detalle de cliente (ruta dedicada) llegará con su propia pantalla.

import type { BusinessClient } from '../api/contracts/business-clients.contract';
import { useBusinessClientsQuery } from '../api/queries';
import { ClientsView } from './clients-view';

export function ClientsContainer() {
  const { data, isPending, isError } = useBusinessClientsQuery();

  const handleOpen = (_client: BusinessClient) => {
    // El detalle de cliente aún no tiene ruta dedicada en el registro de rutas.
    // La analítica (business.clients.open) ya la emite el <Button> del view.
  };

  return (
    <ClientsView
      clients={data?.clients ?? []}
      loading={isPending}
      error={isError}
      onOpen={handleOpen}
    />
  );
}
