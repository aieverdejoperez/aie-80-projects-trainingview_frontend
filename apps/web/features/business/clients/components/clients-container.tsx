'use client';

// clients-container.tsx — wiring de business/clients (cartera del coach).
//
// Cablea el listado, el ALTA de cliente y la navegación a la ficha. El filtro por paso del
// ciclo de vida, el buscador y el orden son estado de PRESENTACIÓN y viven en el view: no
// disparan peticiones, sólo recortan lo que ya está en memoria.
//
// Las dos cosas que antes no existían y aquí se resuelven:
//  · «Nuevo cliente» abre un formulario de verdad (nace `lead`, ver contrato).
//  · «Abrir» navega a la ficha, que ahora sí tiene ruta declarada en lib/routes/config.ts.

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import {
  type BusinessClient,
  ClientEmailTakenError,
} from '../api/contracts/business-clients.contract';
import {
  BUSINESS_CLIENTS_QUERY_KEY,
  useBusinessClientsQuery,
  useCreateClientMutation,
} from '../api/queries';
import { ClientFormModal, type ClientFormSubmit } from './client-form-modal';
import { ClientsView } from './clients-view';

/**
 * Ruta de la ficha de un cliente.
 *
 * El builder del registro devuelve el path con el segmento dinámico todavía en forma de
 * token —es metadata, no una plantilla— así que el id se sustituye aquí. Mismo patrón que
 * `seasons-creator` con su `planId`. La ruta NUNCA se escribe a mano: además de que el
 * guard B9 lo caza, se rompería en silencio el día que el registro la cambie.
 */
function clientDetailHref(clientId: string): string {
  return ROUTES.app.business.clients.byClient().replace('[clientId]', clientId);
}

export function ClientsContainer() {
  const queryClient = useQueryClient();
  const router = useLocalizedRouter();
  const { data, isPending, isError } = useBusinessClientsQuery();

  const [formOpen, setFormOpen] = useState(false);
  const [submitError, setSubmitError] = useState(false);
  const [emailTaken, setEmailTaken] = useState(false);

  const createClient = useCreateClientMutation({
    onSuccess: (client) => {
      queryClient.invalidateQueries({ queryKey: BUSINESS_CLIENTS_QUERY_KEY });
      setFormOpen(false);
      // Se entra directo a su ficha: el alta no termina al crear el contacto, termina
      // cuando se le contrata algo — y eso se hace ahí. Dejarlo en la lista obligaría a
      // buscar entre dieciocho filas al que se acaba de crear.
      router.push(clientDetailHref(client.id));
    },
    onError: (error) => {
      // Correo repetido no es un fallo del sistema: es un dato que hay que corregir, y se
      // señala en su campo en vez de con un «no se pudo guardar» que invita a reintentar.
      if (error instanceof ClientEmailTakenError) setEmailTaken(true);
      else setSubmitError(true);
    },
  });

  const handleOpen = (client: BusinessClient) => {
    router.push(clientDetailHref(client.id));
  };

  const handleCreate = () => {
    setSubmitError(false);
    setEmailTaken(false);
    setFormOpen(true);
  };

  const handleSubmit = (draft: ClientFormSubmit) => {
    setSubmitError(false);
    setEmailTaken(false);
    createClient.mutate(draft);
  };

  return (
    <>
      <ClientsView
        clients={data?.clients ?? []}
        summary={data?.summary ?? null}
        currency={data?.currency ?? 'EUR'}
        loading={isPending}
        error={isError}
        onOpen={handleOpen}
        onCreate={handleCreate}
      />
      <ClientFormModal
        open={formOpen}
        onOpenChange={setFormOpen}
        submitting={createClient.isPending}
        submitError={submitError}
        emailTaken={emailTaken}
        onSubmit={handleSubmit}
      />
    </>
  );
}
