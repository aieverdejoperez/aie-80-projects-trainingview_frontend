'use client';

// dashboard-container.tsx — wiring de business/dashboard (Resumen).
// Cablea la query de lectura y la mutación de reclamación de cobros; el view no sabe
// que existe react-query.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { OverduePayment } from '../api/contracts/business-dashboard.contract';
import {
  BUSINESS_DASHBOARD_QUERY_KEY,
  useBusinessDashboardQuery,
  useRemindPaymentMutation,
} from '../api/queries';
import { DashboardView } from './dashboard-view';

export function DashboardContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useBusinessDashboardQuery();

  // Acuse local de las reclamaciones enviadas. La respuesta del backend sólo trae el
  // sello de tiempo, así que sin esto el botón volvería a decir «Reclamar» y el
  // entrenador reclamaría dos veces al mismo cliente.
  const [remindedPaymentIds, setRemindedPaymentIds] = useState<string[]>([]);
  const [remindingPaymentId, setRemindingPaymentId] = useState<string | null>(null);
  const [remindError, setRemindError] = useState(false);

  const remindMutation = useRemindPaymentMutation({
    onSuccess: (response) => {
      setRemindingPaymentId(null);
      setRemindedPaymentIds((ids) =>
        ids.includes(response.paymentId) ? ids : [...ids, response.paymentId],
      );
      // El listado trae `remindedAtUtc`: se refresca para que un recargue posterior no
      // dependa del estado local.
      void queryClient.invalidateQueries({
        queryKey: BUSINESS_DASHBOARD_QUERY_KEY,
      });
    },
    onError: () => {
      // Un fallo de red NO puede tumbar la pantalla: es un estado, no una excepción.
      setRemindingPaymentId(null);
      setRemindError(true);
    },
  });

  const handleRemindPayment = (payment: OverduePayment) => {
    setRemindError(false);
    setRemindingPaymentId(payment.id);
    remindMutation.mutate(payment.id);
  };

  return (
    <DashboardView
      data={data ?? null}
      loading={isPending}
      error={isError}
      remindingPaymentId={remindingPaymentId}
      remindedPaymentIds={remindedPaymentIds}
      remindError={remindError}
      onRemindPayment={handleRemindPayment}
    />
  );
}
