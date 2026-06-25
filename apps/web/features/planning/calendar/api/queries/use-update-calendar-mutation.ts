'use client';

// useUpdateCalendarMutation — wrap del contract `updateCalendar` (PATCH /calendars/{id}).
// CRUD multi-calendario (Necesidad TV-708). Edición parcial (name/color).
//
// El hook está cableado y listo (contrato + mock detrás); la UI de renombrar se conectará
// en una iteración posterior (ver nota del container). Invalida la lista al terminar.

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type Calendar,
  type UpdateCalendarRequest,
  updateCalendar,
} from '../contracts/calendars.contract';

export interface UseUpdateCalendarMutationOptions {
  onSuccess?: (data: Calendar) => void;
  onError?: (error: unknown) => void;
}

export function useUpdateCalendarMutation(options: UseUpdateCalendarMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<Calendar, unknown, { id: string; body: UpdateCalendarRequest }>({
    mutationFn: ({ id, body }) => updateCalendar(id, body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'calendars'],
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}
