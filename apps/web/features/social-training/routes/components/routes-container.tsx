'use client';

// routes-container.tsx — wiring de social-training/routes. Cablea useSharedRoutesQuery
// + mutations save/unsave. Renderiza <RoutesView/>. Invalida la query al completar para
// reflejar savedByMe.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { SharedRoute } from '../api/contracts/routes.contract';
import { useSaveRouteMutation, useSharedRoutesQuery, useUnsaveRouteMutation } from '../api/queries';
import { RoutesView } from './routes-view';

export function RoutesContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useSharedRoutesQuery();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ['social-training', 'routes'] });
  const save = useSaveRouteMutation({ onSuccess: invalidate });
  const unsave = useUnsaveRouteMutation({ onSuccess: invalidate });

  const handleSave = (route: SharedRoute) => {
    setPendingId(route.id);
    save.mutate(route.id, { onSettled: () => setPendingId(null) });
  };
  const handleUnsave = (route: SharedRoute) => {
    setPendingId(route.id);
    unsave.mutate(route.id, { onSettled: () => setPendingId(null) });
  };

  return (
    <RoutesView
      routes={data?.routes ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      onSave={handleSave}
      onUnsave={handleUnsave}
    />
  );
}
