// social-training/events — TanStack Query hooks (listado + rsvp).
//
// Query: listado de eventos. Mutación: alternar asistencia (rsvp). Envuelven las
// funciones tipadas del contrato events. Los side effects viven en el container vía
// onSuccess/onError.

'use client';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
  type EventRsvpResponse,
  type TrainingEventsResponse,
  getTrainingEvents,
  rsvpTrainingEvent,
} from '../contracts/events.contract';

export function useTrainingEventsQuery() {
  return useQuery<TrainingEventsResponse>({
    queryKey: ['social-training', 'events'],
    queryFn: () => getTrainingEvents(),
    staleTime: 60 * 1000,
  });
}

export interface UseRsvpEventMutationOptions {
  onSuccess?: (data: EventRsvpResponse) => void;
  onError?: (error: unknown) => void;
}

export function useRsvpEventMutation(options: UseRsvpEventMutationOptions = {}) {
  return useMutation<EventRsvpResponse, unknown, string>({
    mutationFn: (eventId) => rsvpTrainingEvent(eventId),
    onSuccess: options.onSuccess,
    onError: options.onError,
  });
}
