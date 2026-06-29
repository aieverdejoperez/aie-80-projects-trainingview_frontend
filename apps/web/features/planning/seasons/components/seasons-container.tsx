'use client';

// seasons-container.tsx — punto de entrada de la ruta /season/seasons.
//
// Sin `?id=`: carga el listado y redirige automáticamente a la primera temporada
// activa (o la primera disponible). El BOARD (season-detail-view.tsx, Figma
// 17643-16863) es el punto de entrada real — no hay tabla intermedia.
//
// Con `?id=`: muestra el board de la temporada seleccionada (SeasonDetailContainer).
//
// Los estados transitorios (cargando / error / sin temporadas) se delegan a
// SeasonsView, que gestiona sus tres estados con i18n y tokens correctos.

import { ROUTES } from '@/lib/routes/gen';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';

import { useCreateSeasonMutation, usePlanningListQuery } from '../api/queries';
import { NewSeasonModal } from './new-season-modal';
import { SeasonDetailContainer } from './season-detail-container';
import { SeasonsView } from './seasons-view';

/**
 * Container raíz de la ruta de temporadas.
 *
 * Sin `?id=` → redirige al board de la primera temporada activa (o la primera
 * disponible). El board (Figma 17643-16863) es la pantalla principal; la tabla
 * intermedia fue eliminada del flujo.
 *
 * Con `?id=` → board de la temporada seleccionada (SeasonDetailContainer).
 */
export function SeasonsContainer() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  if (id) return <SeasonDetailContainer id={id} />;
  return <SeasonsAutoRedirectContainer />;
}

/**
 * Carga el listado y redirige al board de la primera temporada activa.
 * Delega los estados transitorios (skeleton / error / vacío) a SeasonsView.
 */
function SeasonsAutoRedirectContainer() {
  const router = useRouter();
  const { data, isPending, isError } = usePlanningListQuery();
  const [newModalOpen, setNewModalOpen] = useState(false);

  const createMutation = useCreateSeasonMutation({
    onSuccess: (created) => {
      setNewModalOpen(false);
      router.push(`${ROUTES.app.season.seasons()}?id=${encodeURIComponent(created.id)}`);
    },
  });

  useEffect(() => {
    if (!isPending && !isError && data?.plannings && data.plannings.length > 0) {
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const target = data.plannings.find((p) => p.status === 'activa') ?? data.plannings[0]!;
      router.replace(`${ROUTES.app.season.seasons()}?id=${encodeURIComponent(target.id)}`);
    }
  }, [data, isPending, isError, router]);

  // Mientras carga O mientras hay temporadas y el replace aún no navegó:
  // mantener skeleton para evitar flash del estado vacío.
  const redirecting = !isPending && !isError && (data?.plannings.length ?? 0) > 0;

  return (
    <>
      <SeasonsView
        rows={[]}
        totalCount={0}
        activeCount={0}
        loading={isPending || redirecting}
        error={isError}
        actionPending={false}
        hasActionError={false}
        query=""
        athleteFilter=""
        athleteOptions={[]}
        onQueryChange={() => {}}
        onAthleteFilterChange={() => {}}
        onNew={() => {
          createMutation.reset();
          setNewModalOpen(true);
        }}
        onOpen={() => {}}
        onEdit={() => {}}
        onDuplicate={() => {}}
        onArchive={() => {}}
        onExportPdf={() => {}}
        onDelete={() => {}}
      />
      <NewSeasonModal
        open={newModalOpen}
        onOpenChange={setNewModalOpen}
        submitting={createMutation.isPending}
        submitError={createMutation.isError}
        onSubmit={(body) => createMutation.mutate(body)}
      />
    </>
  );
}
