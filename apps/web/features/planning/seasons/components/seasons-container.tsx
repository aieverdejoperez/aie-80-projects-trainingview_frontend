'use client';

// seasons-container.tsx — wiring estable del LISTADO de temporadas (board de coach, F1b).
//
// Cablea usePlanningListQuery (GET season/list, MSW en dev) + las mutaciones de
// acción de fila (delete/duplicate/setStatus) con invalidación del listado y feedback
// de error visible. Deriva las PlanningListItem del contrato en SeasonRow (formato de
// fechas, etiquetas), gestiona búsqueda/filtro local y navega al detalle.
//
// Nota de fase: el editor/detalle es otra fase. La navegación al detalle usa
// ROUTES.app.season.seasons() + `?id=` (no hay builder con :id todavía); cuando la
// ruta de detalle exista se sustituye por su builder. "Nueva temporada" y "Editar"
// llevan también a la misma ruta con intención (?new / ?id) — el editor las consumirá.

import { ROUTES } from '@/lib/routes/gen';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import type { PlanningStatus } from '../api/contracts/_shared';
import type { PlanningCreateRequest } from '../api/contracts/planning-create.contract';
import type { PlanningListItem } from '../api/contracts/planning-list.contract';
import {
  useCreateSeasonMutation,
  useDeletePlanningMutation,
  useDuplicatePlanningMutation,
  usePlanningListQuery,
  useSetPlanningStatusMutation,
} from '../api/queries';
import { NewSeasonModal } from './new-season-modal';
import { SeasonDetailContainer } from './season-detail-container';
import { SeasonsView } from './seasons-view';
import type { SeasonAthleteOption, SeasonRow } from './seasons-view-props';

const MONTHS_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

/** Formatea "yyyy-MM-dd – yyyy-MM-dd" → "1 Ene – 31 Dic 2026" (estilo del diseño). */
function formatDateRange(startISO: string, endISO: string): string {
  const start = parseISO(startISO);
  const end = parseISO(endISO);
  if (!start || !end) return `${startISO} – ${endISO}`;
  const startStr =
    start.year === end.year
      ? `${start.day} ${MONTHS_ES[start.month]}`
      : `${start.day} ${MONTHS_ES[start.month]} ${start.year}`;
  const endStr = `${end.day} ${MONTHS_ES[end.month]} ${end.year}`;
  return `${startStr} – ${endStr}`;
}

function parseISO(iso: string): { year: number; month: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  const month = Number(match[2]) - 1;
  if (month < 0 || month > 11) return null;
  return { year: Number(match[1]), month, day: Number(match[3]) };
}

/** Subtítulo de la temporada: evento objetivo + fecha objetivo, si existen. */
function buildSubtitle(item: PlanningListItem): string | undefined {
  const parts: string[] = [];
  if (item.target_event) parts.push(item.target_event);
  if (item.target_date) {
    const d = parseISO(item.target_date);
    if (d) parts.push(`${d.day} ${MONTHS_ES[d.month]}`);
  }
  return parts.length > 0 ? parts.join(' · ') : undefined;
}

function toRow(item: PlanningListItem): SeasonRow {
  return {
    id: item.id,
    name: item.name,
    subtitle: buildSubtitle(item),
    sport: item.sport,
    athleteName: item.athlete_name ?? item.group_name,
    dateRange: formatDateRange(item.start_date, item.end_date),
    durationWeeks: item.summary?.duration_weeks,
    model: item.periodization_model,
    status: item.status,
  };
}

/**
 * Container raíz de la ruta de temporadas: ramifica list ↔ detalle según el searchParam
 * `id`. Con `?id=` muestra el DETALLE en lectura (F1c); sin él, el LISTADO (F1b). El
 * puente `?id=` se sustituirá por el builder de ruta de detalle cuando exista.
 */
export function SeasonsContainer() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id');
  if (id) return <SeasonDetailContainer id={id} />;
  return <SeasonsListContainer />;
}

function SeasonsListContainer() {
  const router = useRouter();
  const { data, isPending, isError } = usePlanningListQuery();

  const [query, setQuery] = useState('');
  const [athleteFilter, setAthleteFilter] = useState('');
  const [actionError, setActionError] = useState(false);
  const [newModalOpen, setNewModalOpen] = useState(false);

  const onActionError = () => setActionError(true);
  const onActionSuccess = () => setActionError(false);

  // Alta mínima de temporada (modal): on success cierra el modal, invalida el listado
  // (lo hace el propio hook) y navega a la temporada recién creada con el id devuelto.
  const createMutation = useCreateSeasonMutation({
    onSuccess: (created) => {
      setNewModalOpen(false);
      router.push(`${ROUTES.app.season.seasons()}?id=${encodeURIComponent(created.id)}`);
    },
  });

  const deleteMutation = useDeletePlanningMutation({
    onSuccess: onActionSuccess,
    onError: onActionError,
  });
  const duplicateMutation = useDuplicatePlanningMutation({
    onSuccess: onActionSuccess,
    onError: onActionError,
  });
  const statusMutation = useSetPlanningStatusMutation({
    onSuccess: onActionSuccess,
    onError: onActionError,
  });

  const items = useMemo(() => data?.plannings ?? [], [data]);

  const totalCount = items.length;
  const activeCount = items.filter((p) => p.status === 'activa').length;

  // Opciones del filtro: atletas/grupos únicos del listado (el "Todos los atletas"
  // lo añade el view con su copy i18n).
  const athleteOptions = useMemo<SeasonAthleteOption[]>(() => {
    const seen = new Map<string, string>();
    for (const item of items) {
      const id = item.athlete_id ?? item.group_id;
      const label = item.athlete_name ?? item.group_name;
      if (id && label && !seen.has(id)) seen.set(id, label);
    }
    return [...seen.entries()].map(([id, label]) => ({ id, label }));
  }, [items]);

  const rows = useMemo<SeasonRow[]>(() => {
    const q = query.trim().toLowerCase();
    return items
      .filter((item) => {
        if (athleteFilter && (item.athlete_id ?? item.group_id) !== athleteFilter) return false;
        if (!q) return true;
        const haystack = [item.name, item.athlete_name, item.group_name, item.target_event]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .map(toRow);
  }, [items, query, athleteFilter]);

  // Navegación: el detalle/editor es otra fase. Se navega a la ruta de seasons con
  // intención por query hasta que exista el builder de detalle (?id).
  const goToDetail = (id: string) =>
    router.push(`${ROUTES.app.season.seasons()}?id=${encodeURIComponent(id)}`);
  // "Nueva temporada" abre el modal de alta mínima (antes era un stub `?new=1`).
  const openNewModal = () => {
    createMutation.reset();
    setNewModalOpen(true);
  };
  const submitNewSeason = (body: PlanningCreateRequest) => createMutation.mutate(body);

  const archive = (id: string) => {
    const next: PlanningStatus = 'archivada';
    statusMutation.mutate({ id, status: next });
  };

  const actionPending =
    deleteMutation.isPending || duplicateMutation.isPending || statusMutation.isPending;

  return (
    <>
      <SeasonsView
        rows={rows}
        totalCount={totalCount}
        activeCount={activeCount}
        loading={isPending}
        error={isError}
        actionPending={actionPending}
        hasActionError={actionError}
        query={query}
        athleteFilter={athleteFilter}
        athleteOptions={athleteOptions}
        onQueryChange={setQuery}
        onAthleteFilterChange={setAthleteFilter}
        onNew={openNewModal}
        onOpen={goToDetail}
        onEdit={goToDetail}
        onDuplicate={(id) => duplicateMutation.mutate(id)}
        onArchive={archive}
        onExportPdf={() => {
          // Export PDF es otra fase (no hay endpoint ni generador). Anotado.
        }}
        onDelete={(id) => deleteMutation.mutate(id)}
      />
      <NewSeasonModal
        open={newModalOpen}
        onOpenChange={setNewModalOpen}
        submitting={createMutation.isPending}
        submitError={createMutation.isError}
        onSubmit={submitNewSeason}
      />
    </>
  );
}
