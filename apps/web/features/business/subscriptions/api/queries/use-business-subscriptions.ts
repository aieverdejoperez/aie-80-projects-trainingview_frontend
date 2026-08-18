// business/subscriptions — TanStack Query hooks (cartera de suscripciones + ciclo de vida).
//
// Envuelven las funciones tipadas del contrato. Los side effects (invalidación de cache,
// toasts, tracking) viven en el container vía onSuccess/onError: el hook no decide nada.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type Subscription,
  type SubscriptionsResponse,
  type UpdateSubscriptionRequest,
  cancelBusinessSubscription,
  getBusinessSubscriptions,
  pauseBusinessSubscription,
  resumeBusinessSubscription,
  updateBusinessSubscription,
} from '../contracts/business-subscriptions.contract';

/** Clave de cache de la cartera. Exportada para invalidarla tras pausar/reanudar/cancelar. */
export const BUSINESS_SUBSCRIPTIONS_QUERY_KEY = ['business', 'subscriptions'] as const;

export function useBusinessSubscriptionsQuery() {
  return useQuery<SubscriptionsResponse>({
    queryKey: BUSINESS_SUBSCRIPTIONS_QUERY_KEY,
    queryFn: getBusinessSubscriptions,
    staleTime: 60 * 1000,
  });
}

export interface SubscriptionMutationOptions {
  onSuccess?: (data: Subscription) => void;
  onError?: (error: unknown) => void;
}

/** PATCH — cambiar precio pactado, método de cobro, periodo o auto-renovación. */
export function useUpdateSubscriptionMutation(options: SubscriptionMutationOptions = {}) {
  return useMutation<Subscription, unknown, { id: string; body: UpdateSubscriptionRequest }>({
    mutationFn: ({ id, body }) => updateBusinessSubscription(id, body),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

/** POST /pause — la suscripción sale del MRR y deja de generar cargos. */
export function usePauseSubscriptionMutation(options: SubscriptionMutationOptions = {}) {
  return useMutation<Subscription, unknown, string>({
    mutationFn: (id) => pauseBusinessSubscription(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

/** POST /resume — vuelve a generar cargos desde el ciclo que tocaba. */
export function useResumeSubscriptionMutation(options: SubscriptionMutationOptions = {}) {
  return useMutation<Subscription, unknown, string>({
    mutationFn: (id) => resumeBusinessSubscription(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

/** POST /cancel — baja. No borra el recurso: las facturas emitidas lo referencian. */
export function useCancelSubscriptionMutation(options: SubscriptionMutationOptions = {}) {
  return useMutation<Subscription, unknown, string>({
    mutationFn: (id) => cancelBusinessSubscription(id),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
