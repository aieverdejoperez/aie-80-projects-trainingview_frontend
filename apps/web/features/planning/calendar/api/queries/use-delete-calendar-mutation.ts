'use client';

// useDeleteCalendarMutation — wrap del contract `deleteCalendar` (DELETE /calendars/{id}).
// CRUD multi-calendario (Necesidad TV-708).
//
// Cableado y listo (contrato + mock detrás); la UI de borrar se conectará en una iteración
// posterior (ver nota del container). Invalida la lista al terminar.

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { type DeleteCalendarResponse, deleteCalendar } from '../contracts/calendars.contract';

export interface UseDeleteCalendarMutationOptions {
  onSuccess?: (data: DeleteCalendarResponse) => void;
  onError?: (error: unknown) => void;
}

export function useDeleteCalendarMutation(options: UseDeleteCalendarMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<DeleteCalendarResponse, unknown, string>({
    mutationFn: (id) => deleteCalendar(id),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'calendars'],
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}
