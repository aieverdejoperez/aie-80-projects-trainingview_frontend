'use client';

// services-container.tsx — wiring de business/services (catálogo del coach).
//
// Cablea el listado y las cuatro mutaciones del catálogo: crear, editar, archivar/publicar
// y borrar. La lógica de negocio que NO es de pintar vive aquí:
//
// · El formulario es UNO solo para alta y edición: lo que cambia es si `editing` tiene
//   servicio o no. Dos modales gemelos habrían sido dos sitios donde arreglar cada bug.
// · BORRAR PUEDE SER RECHAZADO. El backend responde 409 cuando el servicio tiene
//   suscripciones (contrato: lo que ha movido dinero es historial). Ese caso no es un error
//   técnico que haya que reintentar, es una respuesta con contenido, así que se traduce a
//   `deleteBlock` y la pantalla ofrece archivar en su lugar.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import {
  type BusinessService,
  ServiceHasSubscriptionsError,
} from '../api/contracts/business-services.contract';
import {
  useBusinessServicesQuery,
  useCreateServiceMutation,
  useDeleteServiceMutation,
  useUpdateServiceMutation,
} from '../api/queries';
import { ServiceFormModal } from './service-form-modal';
import { ServicesView } from './services-view';
import type { ServiceDeleteBlock, ServiceFormSubmit } from './services-view-props';

/** Clave del listado. Se invalida tras cada mutación para que la lista diga la verdad. */
const SERVICES_QUERY_KEY = ['business', 'services', 'list'];

export function ServicesContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useBusinessServicesQuery();

  const [pendingId, setPendingId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<BusinessService | null>(null);
  const [submitError, setSubmitError] = useState(false);
  const [deleteBlock, setDeleteBlock] = useState<ServiceDeleteBlock | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: SERVICES_QUERY_KEY });
  };

  const createService = useCreateServiceMutation({
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
    },
    onError: () => setSubmitError(true),
  });

  const updateService = useUpdateServiceMutation({
    onSuccess: () => {
      invalidate();
      setFormOpen(false);
    },
    onError: () => setSubmitError(true),
  });

  const deleteService = useDeleteServiceMutation({
    onSuccess: invalidate,
    onError: (error) => {
      // 409 tipado: no es un fallo, es el backend diciendo «esto no se borra». Se guarda
      // con sus recuentos para que la pantalla pueda ofrecer archivar.
      if (error instanceof ServiceHasSubscriptionsError && pendingId !== null) {
        setDeleteBlock({
          serviceId: pendingId,
          liveSubscriptions: error.liveSubscriptions,
          totalSubscriptions: error.totalSubscriptions,
        });
      }
    },
  });

  const handleCreate = () => {
    setEditing(null);
    setSubmitError(false);
    setFormOpen(true);
  };

  const handleEdit = (service: BusinessService) => {
    setEditing(service);
    setSubmitError(false);
    setFormOpen(true);
  };

  const handleSubmit = (draft: ServiceFormSubmit) => {
    setSubmitError(false);
    if (draft.id === null) {
      createService.mutate({
        name: draft.name,
        description: draft.description,
        priceCents: draft.priceCents,
        currency: draft.currency,
        billingPeriod: draft.billingPeriod,
        active: draft.active,
        capacity: draft.capacity,
      });
      return;
    }
    updateService.mutate({
      id: draft.id,
      body: {
        name: draft.name,
        description: draft.description,
        priceCents: draft.priceCents,
        currency: draft.currency,
        billingPeriod: draft.billingPeriod,
        active: draft.active,
        capacity: draft.capacity,
        applyPriceToExisting: draft.applyPriceToExisting,
      },
    });
  };

  /** Archivar/publicar. Es un PATCH de `active`, no un borrado: nadie pierde su contrato. */
  const handleToggleActive = (service: BusinessService) => {
    setPendingId(service.id);
    updateService.mutate(
      { id: service.id, body: { active: !service.active } },
      { onSettled: () => setPendingId(null) },
    );
  };

  const handleDelete = (service: BusinessService) => {
    setDeleteBlock(null);
    setPendingId(service.id);
    deleteService.mutate(service.id, { onSettled: () => setPendingId(null) });
  };

  return (
    <>
      <ServicesView
        services={data?.services ?? []}
        loading={isPending}
        error={isError}
        pendingId={pendingId}
        deleteBlock={deleteBlock}
        onCreate={handleCreate}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onToggleActive={handleToggleActive}
        onDismissDeleteBlock={() => setDeleteBlock(null)}
      />
      <ServiceFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        service={editing}
        submitting={createService.isPending || updateService.isPending}
        submitError={submitError}
        onSubmit={handleSubmit}
      />
    </>
  );
}
