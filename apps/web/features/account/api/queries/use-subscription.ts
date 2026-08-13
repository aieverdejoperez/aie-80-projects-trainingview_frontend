'use client';

// Query hooks — account/subscription (R051).
//
// Cubre: subscription detail (get) + acciones pause/cancel del contrato. Hooks puros:
// solo la network call + el state de query/mutación. Los side effects de UI
// (invalidación de cache, redirect al portal de billing, tracking) viven en el
// container, vía onSuccess / onError. El view nunca consume estos hooks.

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type Subscription,
  type SubscriptionDetail,
  cancelSubscription,
  getSubscription,
  pauseSubscription,
} from '../contracts/subscription.contract';

export const SUBSCRIPTION_QUERY_KEY = ['users', 'me', 'subscription'] as const;

export function useSubscriptionQuery() {
  return useQuery({
    queryKey: SUBSCRIPTION_QUERY_KEY,
    queryFn: () => getSubscription(),
    staleTime: 60 * 1000,
  });
}

export interface UseSubscriptionActionOptions {
  onSuccess?: (data: Subscription) => void;
  onError?: (error: unknown) => void;
}

export function usePauseSubscriptionMutation(options: UseSubscriptionActionOptions = {}) {
  return useMutation<Subscription, unknown, void>({
    mutationFn: () => pauseSubscription(),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export function useCancelSubscriptionMutation(options: UseSubscriptionActionOptions = {}) {
  return useMutation<Subscription, unknown, void>({
    mutationFn: () => cancelSubscription(),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}

export type { SubscriptionDetail };
