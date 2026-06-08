'use client';

// network-container.tsx — wiring de train-link/network. Cablea useNetworkQuery y
// renderiza <NetworkView/>.
//
// "Contactar" no tiene mutation en el contrato v0 (el flujo de contacto se
// definirá con diseño); de momento es una acción UI-only que sólo emite el evento
// trainlink.network.contact (via <Button eventId>) y muestra un pending transitorio.

import { useState } from 'react';
import type { CoachCard } from '../api/contracts/network.contract';
import { useNetworkQuery } from '../api/queries';
import { NetworkView } from './network-view';

export function NetworkContainer() {
  const { data, isPending, isError } = useNetworkQuery();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const handleContact = (coach: CoachCard) => {
    setPendingId(coach.id);
    // Sin mutation aún: limpiamos el pending en el siguiente tick para feedback visual.
    setTimeout(() => setPendingId(null), 0);
  };

  return (
    <NetworkView
      coaches={data?.coaches ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      onContact={handleContact}
    />
  );
}
