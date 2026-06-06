'use client';

// billing-container.tsx — wiring de business/billing. Cablea useBusinessInvoicesQuery
// (solo lectura) y renderiza <BillingView/>. "Nueva factura" emite su analítica vía el
// <Button> del view; el formulario/flujo de emisión llega con el mockup.

import { useBusinessInvoicesQuery } from '../api/queries';
import { BillingView } from './billing-view';

export function BillingContainer() {
  const { data, isPending, isError } = useBusinessInvoicesQuery();

  const handleCreate = () => {
    // Emisión de factura: el flujo completo llega con el mockup. La analítica
    // (business.invoices.create) ya la emite el <Button> del view.
  };

  return (
    <BillingView
      invoices={data?.invoices ?? []}
      loading={isPending}
      error={isError}
      onCreate={handleCreate}
    />
  );
}
