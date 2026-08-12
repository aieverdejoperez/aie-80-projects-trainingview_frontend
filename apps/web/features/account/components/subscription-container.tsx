'use client';

// subscription-container.tsx — wiring de settings/subscription. Cablea
// useSubscriptionQuery. El botón "Gestionar" abre el portal de facturación (stub
// v0: el endpoint del portal llegará con BillingSales). Renderiza <SubscriptionView/>.

import { useState } from 'react';

import { useSubscriptionQuery } from '../api/queries';
import { SubscriptionView } from './subscription-view';

export function SubscriptionContainer() {
  const { data, isPending, isError } = useSubscriptionQuery();
  // v0: aún no hay endpoint de portal de billing; el botón queda cableado y el
  // tracking se emite vía eventId. Cuando exista el portal, esto navega a su URL.
  const [managing] = useState(false);

  const handleManage = () => {
    // TODO(billing): abrir el portal de facturación cuando BillingSales lo exponga.
  };

  return (
    <SubscriptionView
      subscription={data?.subscription ?? null}
      invoices={data?.invoices ?? []}
      loading={isPending}
      error={isError}
      managing={managing}
      onManage={handleManage}
    />
  );
}
