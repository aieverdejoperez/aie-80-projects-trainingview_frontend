'use client';

// payments-container.tsx — wiring de train-link/payments. Cablea usePaymentsQuery
// y renderiza <PaymentsView/>. Pantalla display-only (sin mutations en v0).
//
// La divisa del saldo no viene como campo propio en el contrato; se deriva del
// primer pago (todos comparten divisa) con fallback a EUR si la lista está vacía.

import { usePaymentsQuery } from '../api/queries';
import { PaymentsView } from './payments-view';

export function PaymentsContainer() {
  const { data, isPending, isError } = usePaymentsQuery();

  const payments = data?.payments ?? [];
  const currency = payments[0]?.currency ?? 'EUR';

  return (
    <PaymentsView
      payments={payments}
      balanceCents={data?.balanceCents ?? 0}
      currency={currency}
      loading={isPending}
      error={isError}
    />
  );
}
