'use client';

// useCreateCalendarMutation — wrap del contract `createCalendar` (POST /calendars) en
// TanStack `useMutation`. CRUD multi-calendario (Necesidad TV-708, visión Martí).
//
// Al crear con éxito invalida la query de la lista de calendarios (['planning',
// 'calendars']) para que el selector refresque y muestre el nuevo calendario. El mapping
// de errores de UI vive en el container vía `onError`.

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  type Calendar,
  type CreateCalendarRequest,
  createCalendar,
} from '../contracts/calendars.contract';

export interface UseCreateCalendarMutationOptions {
  onSuccess?: (data: Calendar) => void;
  onError?: (error: unknown) => void;
}

export function useCreateCalendarMutation(options: UseCreateCalendarMutationOptions = {}) {
  const queryClient = useQueryClient();
  return useMutation<Calendar, unknown, CreateCalendarRequest>({
    mutationFn: (body) => createCalendar(body),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'calendars'],
      });
      options.onSuccess?.(data);
    },
    onError: options.onError,
  });
}
