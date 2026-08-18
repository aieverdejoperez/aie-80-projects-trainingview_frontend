'use client';

// events-container.tsx — wiring de social-training/events. Cablea useTrainingEventsQuery
// + mutation rsvp (toggle). Renderiza <EventsView/>. Invalida la query al completar para
// reflejar attending + attendeeCount.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { TrainingEvent } from '../api/contracts/events.contract';
import { useRsvpEventMutation, useTrainingEventsQuery } from '../api/queries';
import { EventsView } from './events-view';

export function EventsContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useTrainingEventsQuery();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const rsvp = useRsvpEventMutation({
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['social-training', 'events'],
      }),
  });

  const handleRsvp = (event: TrainingEvent) => {
    setPendingId(event.id);
    rsvp.mutate(event.id, { onSettled: () => setPendingId(null) });
  };

  return (
    <EventsView
      events={data?.events ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      onRsvp={handleRsvp}
    />
  );
}
