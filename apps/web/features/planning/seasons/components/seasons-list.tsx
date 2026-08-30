'use client';

// seasons-list.tsx — CONTENEDOR del listado de temporadas (`SeasonsView`).
//
// Por que este fichero existe: `seasons-view.tsx` estaba escrito entero —tabla,
// badge de estado, menu de fila— y NO LO MONTABA NADIE. `seasons-container.tsx`
// devolvia el creator en todas sus ramas, asi que /season/seasons acababa en el
// estado vacio «Aun no hay temporadas» con cinco temporadas en la lista. Aqui se
// cablea la view contra `useSeasonListQuery` y las mutaciones de fila.
//
// Por que NO se llama `*-container.tsx`: `scripts/audit-view-required.mjs` exige
// un `<base>-view.tsx` hermano por cada `<base>-container.tsx`, y la view de esta
// pantalla es `seasons-view.tsx` (compartida con la ruta /season/[slug]/plan, que
// es la que declara el slice). El container de ruta sigue siendo
// `seasons-container.tsx`: monta esto en su rama SIN slug.

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { useMemo, useState } from 'react';

import {
  useCreateSeasonMutation,
  useDeleteSeasonMutation,
  useDuplicateSeasonMutation,
  useSeasonListQuery,
  useSetSeasonStatusMutation,
} from '../api/queries';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useSeasonStore } from '../season-store';
import { DeleteSeasonModal } from './delete-season-modal';
import { NewSeasonModal } from './new-season-modal';
import {
  athleteOptionsFrom,
  countActiveSeasons,
  filterSeasons,
  toSeasonRows,
} from './seasons-rows';
import { SeasonsView } from './seasons-view';

export function SeasonsListContainer() {
  const router = useLocalizedRouter();

  // El userId con el que el top-nav hidrata el store (`useHydrateSeasons`). Se lee
  // de ahi y no de `features/auth` porque el guard B1 prohibe que una feature
  // importe de otra; ademas asi la clave de query es LA MISMA y las dos pantallas
  // comparten cache en vez de pedir la lista dos veces.
  const ownerUserId = useSeasonStore((s) => s.ownerUserId);
  const upsertSeason = useSeasonStore((s) => s.upsertSeason);
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);

  const listQuery = useSeasonListQuery(ownerUserId);

  const [query, setQuery] = useState('');
  const [athleteFilter, setAthleteFilter] = useState('');
  const [newModalOpen, setNewModalOpen] = useState(false);
  const [deleteSeasonId, setDeleteSeasonId] = useState<string | null>(null);

  const seasons = useMemo(() => listQuery.data?.seasons ?? [], [listQuery.data]);

  const visible = useMemo(
    () => filterSeasons(seasons, query, athleteFilter),
    [seasons, query, athleteFilter],
  );
  const rows = useMemo(() => toSeasonRows(visible), [visible]);
  const athleteOptions = useMemo(() => athleteOptionsFrom(seasons), [seasons]);

  /** Ruta canonica de una temporada a partir de su id (slug = nombre + sufijo del id). */
  const seasonHref = (id: string, route: string): string | null => {
    const season = seasons.find((s) => s.id === id);
    if (!season) return null;
    return withSeasonSlug(route, buildSeasonSlug(season));
  };

  const goToSeason = (id: string, route: string) => {
    const href = seasonHref(id, route);
    if (href) router.push(href);
  };

  const duplicateMutation = useDuplicateSeasonMutation();
  const statusMutation = useSetSeasonStatusMutation();
  const deleteMutation = useDeleteSeasonMutation({
    onSuccess: () => setDeleteSeasonId(null),
  });
  const createMutation = useCreateSeasonMutation({
    onSuccess: (created) => {
      upsertSeason({
        id: created.id,
        name: created.name,
        sportId: created.sport_id ?? undefined,
        athlete_id: created.athlete_id,
        group_id: created.group_id,
        status: created.status,
      });
      setActiveSeason(created.id);
      setNewModalOpen(false);
      router.push(withSeasonSlug(ROUTES.app.season.bySeason.plan(), buildSeasonSlug(created)));
    },
  });

  const actionPending =
    duplicateMutation.isPending || statusMutation.isPending || deleteMutation.isPending;
  const hasActionError =
    duplicateMutation.isError || statusMutation.isError || deleteMutation.isError;

  return (
    <>
      <SeasonsView
        rows={rows}
        totalCount={seasons.length}
        activeCount={countActiveSeasons(seasons)}
        loading={listQuery.isPending}
        error={listQuery.isError}
        actionPending={actionPending}
        hasActionError={hasActionError}
        query={query}
        athleteFilter={athleteFilter}
        athleteOptions={athleteOptions}
        onQueryChange={setQuery}
        onAthleteFilterChange={setAthleteFilter}
        onNew={() => setNewModalOpen(true)}
        onOpen={(id) => goToSeason(id, ROUTES.app.season.bySeason.plan())}
        // «Editar temporada» abre su PLANIFICACION: es la unica pantalla donde
        // hoy se edita una temporada (no hay modal de edicion; `updateSeason`
        // existe en el contrato pero sin UI que lo llame).
        onEdit={(id) => goToSeason(id, ROUTES.app.season.bySeason.plan())}
        onDuplicate={(id) => duplicateMutation.mutate(id)}
        onArchive={(id) => statusMutation.mutate({ id, status: 'archivada' })}
        onActivate={(id) => statusMutation.mutate({ id, status: 'activa' })}
        onPrivacy={(id) => goToSeason(id, ROUTES.app.season.bySeason.privacy())}
        onDelete={(id) => setDeleteSeasonId(id)}
        // onExportPdf NO se pasa a proposito: no hay endpoint de exportacion de
        // temporada (ni contrato ni handler MSW). La view oculta la entrada del
        // menu cuando falta el handler — antes que ofrecer un boton que no hace
        // nada. Cuando exista `exportSeasonPdf`, se cablea aqui.
      />

      <NewSeasonModal
        open={newModalOpen}
        onOpenChange={setNewModalOpen}
        submitting={createMutation.isPending}
        submitError={createMutation.error}
        // Sin listas de atletas/grupos: viven en `features/athletes` y el guard B1
        // impide leerlas desde aqui. El top-nav (capa `components/`) es quien las
        // inyecta en su copia del modal.
        onSubmit={(body) => createMutation.mutate(body)}
      />

      <DeleteSeasonModal
        seasonId={deleteSeasonId}
        open={deleteSeasonId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteSeasonId(null);
        }}
        submitting={deleteMutation.isPending}
        submitError={deleteMutation.isError}
        onConfirm={(id) => deleteMutation.mutate(id)}
      />
    </>
  );
}
