'use client';

// services-container.tsx — wiring de business/services. Cablea useBusinessServicesQuery
// + la mutación de borrado (con invalidación de la lista). Crear/editar emiten su
// analítica vía el <Button> del view; el formulario completo llega con el mockup.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import type { BusinessService } from '../api/contracts/business-services.contract';
import { useBusinessServicesQuery, useDeleteServiceMutation } from '../api/queries';
import { ServicesView } from './services-view';

export function ServicesContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useBusinessServicesQuery();
  const [pendingId, setPendingId] = useState<string | null>(null);

  const deleteService = useDeleteServiceMutation({
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ['business', 'services', 'list'],
      });
    },
  });

  const handleCreate = () => {
    // Alta de servicio: el formulario completo llega con el mockup. La analítica
    // (business.services.create) ya la emite el <Button> del view.
  };

  const handleEdit = (_service: BusinessService) => {
    // Edición: idem — formulario pendiente de mockup; analítica vía el <Button>.
  };

  const handleDelete = (service: BusinessService) => {
    setPendingId(service.id);
    deleteService.mutate(service.id, { onSettled: () => setPendingId(null) });
  };

  return (
    <ServicesView
      services={data?.services ?? []}
      loading={isPending}
      error={isError}
      pendingId={pendingId}
      onCreate={handleCreate}
      onEdit={handleEdit}
      onDelete={handleDelete}
    />
  );
}
