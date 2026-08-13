'use client';

// client-detail-container.tsx — wiring de la ficha de cliente
// (/business/clients/[clientId]).
//
// Junta tres fuentes que hasta ahora no se habían mirado nunca a la vez:
//   · el CLIENTE (business/clients/{id}),
//   · sus SUSCRIPCIONES (business/subscriptions, filtradas por clientId),
//   · el CATÁLOGO (business/services), para poder contratarle algo.
//
// POR QUÉ SE FILTRAN LAS SUSCRIPCIONES EN EL CLIENTE Y NO EN EL SERVIDOR
//
// El contrato no expone hoy `GET business/subscriptions?clientId=…`. Se podría haber
// inventado, pero la cartera completa de un coach son decenas de filas, no miles, y ya se
// pide entera en el Resumen —así que filtrarla aquí reaprovecha una respuesta cacheada en
// vez de abrir una petición nueva. Cuando la cartera crezca lo suficiente para que eso deje
// de ser cierto, el sitio a tocar es el contrato, y sólo él.

import { useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';

import { useBusinessServicesQuery } from '../../services/api/queries';
import { createBusinessSubscription } from '../../subscriptions/api/contracts/business-subscriptions.contract';
import type { Subscription } from '../../subscriptions/api/contracts/business-subscriptions.contract';
import { BUSINESS_SUBSCRIPTIONS_QUERY_KEY } from '../../subscriptions/api/queries';
import {
  useBusinessSubscriptionsQuery,
  useCancelSubscriptionMutation,
  usePauseSubscriptionMutation,
  useResumeSubscriptionMutation,
} from '../../subscriptions/api/queries';
import type { ClientStatus } from '../api/contracts/business-clients.contract';
import {
  BUSINESS_CLIENTS_QUERY_KEY,
  useBusinessClientQuery,
  useUpdateClientMutation,
} from '../api/queries';
import { ClientDetailView } from './client-detail-view';
import type { SubscriptionAction } from './client-detail-view-props';
import { SubscribeModal, type SubscribeSubmit } from './subscribe-modal';

export interface ClientDetailContainerProps {
  clientId: string;
}

export function ClientDetailContainer({ clientId }: ClientDetailContainerProps) {
  const queryClient = useQueryClient();

  const clientQuery = useBusinessClientQuery(clientId);
  const subscriptionsQuery = useBusinessSubscriptionsQuery();
  const servicesQuery = useBusinessServicesQuery();

  const [pendingSubscriptionId, setPendingSubscriptionId] = useState<string | null>(null);
  const [actionError, setActionError] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [subscribing, setSubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState(false);

  const subscriptions = useMemo(
    () => (subscriptionsQuery.data?.subscriptions ?? []).filter((sub) => sub.clientId === clientId),
    [subscriptionsQuery.data, clientId],
  );

  /**
   * Tras tocar una suscripción hay que invalidar TAMBIÉN clientes y servicios: el MRR del
   * embudo y el recuento de plazas del catálogo se derivan de la cartera, así que si sólo
   * se refrescaran las suscripciones el resto de la app seguiría enseñando los números de
   * antes de la acción.
   */
  const invalidateAll = () => {
    queryClient.invalidateQueries({
      queryKey: BUSINESS_SUBSCRIPTIONS_QUERY_KEY,
    });
    queryClient.invalidateQueries({ queryKey: BUSINESS_CLIENTS_QUERY_KEY });
    queryClient.invalidateQueries({
      queryKey: ['business', 'clients', 'detail', clientId],
    });
    queryClient.invalidateQueries({
      queryKey: ['business', 'services', 'list'],
    });
    queryClient.invalidateQueries({ queryKey: ['business', 'dashboard'] });
  };

  const onMutationSettled = () => {
    setPendingSubscriptionId(null);
  };

  const pauseSubscription = usePauseSubscriptionMutation({
    onSuccess: invalidateAll,
    onError: () => setActionError(true),
  });
  const resumeSubscription = useResumeSubscriptionMutation({
    onSuccess: invalidateAll,
    onError: () => setActionError(true),
  });
  const cancelSubscription = useCancelSubscriptionMutation({
    onSuccess: invalidateAll,
    onError: () => setActionError(true),
  });

  const updateClient = useUpdateClientMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['business', 'clients', 'detail', clientId],
      });
      queryClient.invalidateQueries({ queryKey: BUSINESS_CLIENTS_QUERY_KEY });
    },
    onError: () => setActionError(true),
  });

  const handleChangeStatus = (status: ClientStatus) => {
    setActionError(false);
    updateClient.mutate({ id: clientId, body: { status } });
  };

  const handleSubscriptionAction = (subscription: Subscription, action: SubscriptionAction) => {
    setActionError(false);
    setPendingSubscriptionId(subscription.id);
    const options = { onSettled: onMutationSettled };
    if (action === 'pause') pauseSubscription.mutate(subscription.id, options);
    else if (action === 'resume') resumeSubscription.mutate(subscription.id, options);
    else cancelSubscription.mutate(subscription.id, options);
  };

  /**
   * Alta de suscripción. Se llama al contrato directamente en vez de a un hook porque el
   * descuento hay que ARMARLO a partir de lo que el formulario recoge: el schema exige que
   * un precio por debajo del catálogo venga con su descuento declarado (tipo, cuantía y
   * motivo), y esa traducción es lógica de negocio, no de pintar.
   */
  const handleSubscribe = async (draft: SubscribeSubmit) => {
    const service = servicesQuery.data?.services.find((item) => item.id === draft.serviceId);
    if (!service) return;

    setSubscribing(true);
    setSubscribeError(false);
    try {
      const discountCents = service.priceCents - draft.agreedPriceCents;
      await createBusinessSubscription({
        clientId,
        serviceId: draft.serviceId,
        agreedPriceCents: draft.agreedPriceCents,
        discount:
          discountCents > 0 && draft.discountReason !== null
            ? {
                kind: 'amount',
                percent: null,
                amountCents: discountCents,
                reason: draft.discountReason,
                untilUtc: null,
              }
            : null,
        billingPeriod: service.billingPeriod,
        payment: {
          method: draft.method,
          automatic: draft.automatic,
          reference: null,
          // El medio se registra como sano: aún no ha habido ningún cobro que pudiera
          // haber fallado. `expiresOn` va a null porque el alta no pide los datos de la
          // tarjeta —eso es una pasarela de pago, no un formulario de contratación.
          health: draft.method === 'card' ? 'missing' : 'ok',
          expiresOn: null,
        },
        firstChargeAtUtc: draft.firstChargeAtUtc,
        autoRenew: true,
      });
      invalidateAll();
      setSubscribeOpen(false);
    } catch {
      setSubscribeError(true);
    } finally {
      setSubscribing(false);
    }
  };

  const notFound =
    clientQuery.isError &&
    // 404 = el cliente no existe. Cualquier otro fallo es un problema de red y no debe
    // decirle al coach que su cliente ha desaparecido.
    (clientQuery.error as { response?: { status?: number } } | null)?.response?.status === 404;

  return (
    <>
      <ClientDetailView
        client={clientQuery.data ?? null}
        subscriptions={subscriptions}
        currency={subscriptionsQuery.data?.summary.currency ?? 'EUR'}
        loading={clientQuery.isPending || subscriptionsQuery.isPending}
        error={clientQuery.isError || subscriptionsQuery.isError}
        notFound={notFound}
        pendingSubscriptionId={pendingSubscriptionId}
        savingStatus={updateClient.isPending}
        actionError={actionError}
        onChangeStatus={handleChangeStatus}
        onSubscriptionAction={handleSubscriptionAction}
        onSubscribe={() => {
          setSubscribeError(false);
          setSubscribeOpen(true);
        }}
      />
      <SubscribeModal
        open={subscribeOpen}
        onOpenChange={setSubscribeOpen}
        clientName={clientQuery.data?.name ?? ''}
        services={servicesQuery.data?.services ?? []}
        existing={subscriptions}
        submitting={subscribing}
        submitError={subscribeError}
        onSubmit={handleSubscribe}
      />
    </>
  );
}
