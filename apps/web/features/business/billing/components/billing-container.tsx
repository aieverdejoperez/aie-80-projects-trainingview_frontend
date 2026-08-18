'use client';

// billing-container.tsx — wiring de business/billing.
// Cablea el listado, el DETALLE de la factura abierta y las cuatro acciones del ciclo de
// vida (descargar, enviar, cobrar, rectificar). El view no sabe que existe react-query ni
// toca el DOM para descargar: eso también es wiring y vive aquí.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useBusinessClientsQuery } from '../../clients/api/queries';
import { useBusinessServicesQuery } from '../../services/api/queries';
import {
  BUSINESS_INVOICES_QUERY_KEY,
  useBusinessInvoiceQuery,
  useBusinessInvoicesQuery,
  useDownloadInvoicePdfMutation,
  useRectifyInvoiceMutation,
  useRegisterInvoicePaymentMutation,
  useSendInvoiceMutation,
} from '../api/queries';
import { useCreateInvoiceMutation } from '../api/queries';
import { BillingView } from './billing-view';
import type { InvoiceAction, NewInvoiceSubmit } from './billing-view-props';
import { NewInvoiceModal } from './new-invoice-modal';

/**
 * Parámetro con el que se llega desde la ficha de un atleta ("Facturas"). Va en la URL y
 * no en un store porque tiene que sobrevivir a un F5 y funcionar si alguien pega el
 * enlace — igual que el sujeto (`?athlete=`) de las pantallas de temporada.
 */
const CLIENT_PARAM = 'client';

export function BillingContainer() {
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const router = useLocalizedRouter();
  const pathname = usePathname();

  const clientId = searchParams.get(CLIENT_PARAM);
  const { data, isPending, isError } = useBusinessInvoicesQuery(clientId);

  /**
   * Quitar el filtro es NAVEGAR, no cambiar un estado local: si sólo se limpiara en
   * memoria, la URL seguiría diciendo `?client=…` y recargar volvería a filtrar.
   * `replace` y no `push`: quitar un filtro no merece una entrada en el historial.
   */
  const handleClearClientFilter = () => {
    const next = new URLSearchParams(searchParams.toString());
    next.delete(CLIENT_PARAM);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<InvoiceAction | null>(null);
  const [actionError, setActionError] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [createError, setCreateError] = useState(false);

  const detailQuery = useBusinessInvoiceQuery(selectedInvoiceId);

  /** Tras cualquier cambio de estado hay que refrescar lista y detalle: el estado cambió. */
  const refresh = () => {
    void queryClient.invalidateQueries({
      queryKey: BUSINESS_INVOICES_QUERY_KEY,
    });
    void queryClient.invalidateQueries({
      queryKey: ['business', 'invoices', 'detail'],
    });
  };

  const settle = () => setPendingAction(null);
  const fail = () => {
    // Un 409 (transición ilegal) o un fallo de red es un ESTADO de la pantalla, no una
    // excepción que la tumbe.
    setPendingAction(null);
    setActionError(true);
  };

  const sendMutation = useSendInvoiceMutation({
    onSuccess: () => {
      settle();
      refresh();
    },
    onError: fail,
  });

  const paymentMutation = useRegisterInvoicePaymentMutation({
    onSuccess: () => {
      settle();
      refresh();
    },
    onError: fail,
  });

  const rectifyMutation = useRectifyInvoiceMutation({
    onSuccess: (rectification) => {
      settle();
      refresh();
      // La rectificativa es un documento NUEVO: el panel salta a él, que es lo que el
      // coach quiere revisar justo después de emitirla.
      setSelectedInvoiceId(rectification.id);
    },
    onError: fail,
  });

  const downloadMutation = useDownloadInvoicePdfMutation({
    onSuccess: (blob, invoiceId) => {
      settle();
      // Descarga por object URL: no hay endpoint público al que apuntar un <a href>,
      // el PDF viaja autenticado por el apiClient.
      const reference =
        data?.invoices.find((invoice) => invoice.id === invoiceId)?.reference ?? invoiceId;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${reference}.pdf`;
      anchor.click();
      URL.revokeObjectURL(url);
    },
    onError: fail,
  });

  const handleInvoiceAction = (action: InvoiceAction, invoiceId: string) => {
    setActionError(false);
    setPendingAction(action);
    if (action === 'download') downloadMutation.mutate(invoiceId);
    else if (action === 'send') sendMutation.mutate(invoiceId);
    else if (action === 'rectify') rectifyMutation.mutate(invoiceId);
    else {
      // Cobro: por ahora se registra con la forma de cobro pactada en la propia factura.
      // El selector de método llegará con la pantalla de cobro (aún sin diseño).
      const method = detailQuery.data?.paymentMethod ?? 'transfer';
      paymentMutation.mutate({ id: invoiceId, body: { method } });
    }
  };

  const handleSelectInvoice = (invoiceId: string | null) => {
    setActionError(false);
    setPendingAction(null);
    setSelectedInvoiceId(invoiceId);
  };

  // Cartera y catálogo: el formulario los necesita para poder asociar la factura a
  // alguien y traerse el precio de un servicio en vez de teclearlo a mano.
  const clientsQuery = useBusinessClientsQuery();
  const servicesQuery = useBusinessServicesQuery();
  const createInvoice = useCreateInvoiceMutation({
    onSuccess: () => {
      setCreateOpen(false);
      setCreateError(false);
    },
    onError: () => setCreateError(true),
  });

  const handleCreate = () => {
    setCreateError(false);
    setCreateOpen(true);
  };

  const handleSubmitInvoice = (draft: NewInvoiceSubmit) => {
    setCreateError(false);
    createInvoice.mutate(draft);
  };

  return (
    <>
      <BillingView
        invoices={data?.invoices ?? []}
        loading={isPending}
        error={isError}
        onCreate={handleCreate}
        selectedInvoiceId={selectedInvoiceId}
        onSelectInvoice={handleSelectInvoice}
        detail={detailQuery.data ?? null}
        detailLoading={selectedInvoiceId !== null && detailQuery.isPending}
        detailError={detailQuery.isError}
        pendingAction={pendingAction}
        actionError={actionError}
        onInvoiceAction={handleInvoiceAction}
        clientFilter={
          clientId
            ? // El nombre sale de las propias facturas: es el único dato de cliente que
              // esta pantalla tiene. Sin facturas no hay nombre y se dice el id, que al
              // menos es verdad (la alternativa sería pedir `business/clients/{id}` sólo
              // para pintar un rótulo).
              { id: clientId, name: data?.invoices[0]?.clientName ?? null }
            : null
        }
        onClearClientFilter={handleClearClientFilter}
      />
      <NewInvoiceModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        clients={clientsQuery.data?.clients ?? []}
        services={servicesQuery.data?.services ?? []}
        submitting={createInvoice.isPending}
        submitError={createError}
        onSubmit={handleSubmitInvoice}
      />
    </>
  );
}
