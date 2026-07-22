'use client';

// season-detail-container.tsx — wiring del board de detalle (F1c lectura + F2 editor + F3 modales).
//
// Doctrina Temporada≠Planificación: `id` es el id de la TEMPORADA (?id= de la
// card del listado); el árbol que se muestra/edita es su PLANIFICACIÓN ACTIVA
// (useActivePlanQuery). Los CRUD de ciclo operan sobre el plan (plan/:planId/*)
// e invalidan tanto el detalle del plan como el plan activo de la temporada.
// F2: editMode local + hooks granulares de ciclo (crear/borrar).
// F3: estado para los tres modales de edición (macrociclo, mesociclo, microciclo)
//     + hooks de update (PATCH). Los modales se montan aquí (fuera del view — la view
//     es pura y no puede importar de api/).

import { ROUTES } from '@/lib/routes/gen';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { Macrocycle, Mesocycle, Microcycle } from '../api/contracts/_shared';
import {
  useActivatePlanMutation,
  useActivePlanQuery,
  useCreateMacrocycleMutation,
  useCreateMesocycleMutation,
  useCreateMicrocycleMutation,
  useCreatePlanMutation,
  useDeleteMacrocycleMutation,
  useDeleteMesocycleMutation,
  useDeleteMicrocycleMutation,
  usePlanVersionsQuery,
  useUpdateMacrocycleMutation,
  useUpdateMesocycleMutation,
  useUpdateMicrocycleMutation,
} from '../api/queries';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useActiveSeason } from '../season-store';
import { EditMacrocycleModal } from './edit-macrocycle-modal';
import { EditMesocycleModal } from './edit-mesocycle-modal';
import { EditMicrocycleModal } from './edit-microcycle-modal';
import { SeasonDetailView } from './season-detail-view';
import type { CreateMacroArgs, CreateMesoArgs, CreateMicroArgs } from './season-detail-view-props';
import { usePlanificationVisibilityController } from './use-planification-visibility';
import { useSeasonVisibilityController } from './use-season-visibility';

export function SeasonDetailContainer({ id }: { id: string }) {
  const router = useRouter();
  // `id` = TEMPORADA; el board muestra su planificación ACTIVA.
  const { data, isPending, isError } = useActivePlanQuery(id);
  const { data: planVersionsData, isPending: planVersionsLoading } = usePlanVersionsQuery(id);
  const planVersions = planVersionsData?.plannings ?? [];
  const { visibility, visibilityLoading, visibilityError, visibilityChanging, onToggleVisibility } =
    useSeasonVisibilityController(id);
  const {
    visibility: planificationVisibility,
    visibilityLoading: planificationVisibilityLoading,
    visibilityError: planificationVisibilityError,
    visibilityChanging: planificationVisibilityChanging,
    onSetVisibility: onSetPlanificationVisibility,
  } = usePlanificationVisibilityController(data?.id ?? '');
  const [editMode, setEditMode] = useState(false);
  // Slug de la temporada activa para el back a /season/<slug>/plan.
  const activeSeason = useActiveSeason();

  // Los CRUD de ciclo operan sobre el PLAN activo (plan/:planId/*). Hasta que
  // el query resuelve, planId es '' — los botones de edición solo se renderizan
  // con data cargada, así que ninguna mutación puede dispararse antes.
  const planId = data?.id ?? '';

  const activatePlanMutation = useActivatePlanMutation({ seasonId: id });
  const createPlanMutation = useCreatePlanMutation({ seasonId: id });

  const onSelectPlan = (selectedPlanId: string) => {
    if (selectedPlanId && selectedPlanId !== planId && !activatePlanMutation.isPending) {
      activatePlanMutation.mutate(selectedPlanId);
    }
  };

  const onCreatePlan = () => {
    if (createPlanMutation.isPending) return;
    createPlanMutation.mutate({
      name: 'Planificación v' + (planVersions.length + 1),
      copy_from_plan_id: planId || undefined,
    });
  };

  // ── Hooks de ciclo F2 — crear / borrar ──────────────────────────────────
  const createMacroMutation = useCreateMacrocycleMutation({
    planId,
    seasonId: id,
  });
  const deleteMacroMutation = useDeleteMacrocycleMutation({
    planId,
    seasonId: id,
  });
  const createMesoMutation = useCreateMesocycleMutation({
    planId,
    seasonId: id,
  });
  const deleteMesoMutation = useDeleteMesocycleMutation({
    planId,
    seasonId: id,
  });
  const createMicroMutation = useCreateMicrocycleMutation({
    planId,
    seasonId: id,
  });
  const deleteMicroMutation = useDeleteMicrocycleMutation({
    planId,
    seasonId: id,
  });

  // ── Hooks de ciclo F3 — actualizar (PATCH) ───────────────────────────────
  const updateMacroMutation = useUpdateMacrocycleMutation({
    planId,
    seasonId: id,
  });
  const updateMesoMutation = useUpdateMesocycleMutation({
    planId,
    seasonId: id,
  });
  const updateMicroMutation = useUpdateMicrocycleMutation({
    planId,
    seasonId: id,
  });

  // ── Estado de modales F3 — qué ciclo se está editando ───────────────────
  const [editingMacro, setEditingMacro] = useState<Macrocycle | null>(null);
  // Para meso + micro necesitamos el contexto de ids padre para la mutación.
  const [editingMeso, setEditingMeso] = useState<{
    macroId: string;
    meso: Mesocycle;
  } | null>(null);
  const [editingMicro, setEditingMicro] = useState<{
    macroId: string;
    mesoId: string;
    micro: Microcycle;
  } | null>(null);

  const editLoading =
    createMacroMutation.isPending ||
    deleteMacroMutation.isPending ||
    updateMacroMutation.isPending ||
    createMesoMutation.isPending ||
    deleteMesoMutation.isPending ||
    updateMesoMutation.isPending ||
    createMicroMutation.isPending ||
    deleteMicroMutation.isPending ||
    updateMicroMutation.isPending;

  const onBack = () =>
    router.push(withSeasonSlug(ROUTES.app.season.bySeason.plan(), buildSeasonSlug(activeSeason)));

  // ── Callbacks F2 (crear / borrar) ───────────────────────────────────────
  const onCreateMacro = (args: CreateMacroArgs) =>
    createMacroMutation.mutate({
      body: {
        name: args.name,
        start_date: args.start_date,
        end_date: args.end_date,
        objectives: [],
      },
    });

  const onDeleteMacro = (macroId: string) => deleteMacroMutation.mutate({ macroId });

  const onCreateMeso = (macroId: string, args: CreateMesoArgs) =>
    createMesoMutation.mutate({
      macroId,
      body: {
        name: args.name,
        type: 'preparation_general',
        start_date: args.start_date,
        end_date: args.end_date,
        objectives: [],
      },
    });

  const onDeleteMeso = (macroId: string, mesoId: string) =>
    deleteMesoMutation.mutate({ macroId, mesoId });

  const onCreateMicro = (macroId: string, mesoId: string, args: CreateMicroArgs) =>
    createMicroMutation.mutate({
      macroId,
      mesoId,
      body: {
        name: args.name,
        focus: 'volume',
        start_date: args.start_date,
        end_date: args.end_date,
        notes: '',
      },
    });

  const onDeleteMicro = (macroId: string, mesoId: string, microId: string) =>
    deleteMicroMutation.mutate({ macroId, mesoId, microId });

  // ── Callbacks F3 (abrir modal) ───────────────────────────────────────────
  const onEditMacro = (macro: Macrocycle) => {
    updateMacroMutation.reset();
    setEditingMacro(macro);
  };
  const onEditMeso = (macroId: string, meso: Mesocycle) => {
    updateMesoMutation.reset();
    setEditingMeso({ macroId, meso });
  };
  const onEditMicro = (macroId: string, mesoId: string, micro: Microcycle) => {
    updateMicroMutation.reset();
    setEditingMicro({ macroId, mesoId, micro });
  };

  return (
    <>
      <SeasonDetailView
        planning={data}
        loading={isPending}
        error={isError}
        visibility={visibility}
        visibilityLoading={visibilityLoading}
        visibilityError={visibilityError}
        visibilityChanging={visibilityChanging}
        onToggleVisibility={onToggleVisibility}
        planificationVisibility={planificationVisibility}
        planificationVisibilityLoading={planificationVisibilityLoading}
        planificationVisibilityError={planificationVisibilityError}
        planificationVisibilityChanging={planificationVisibilityChanging}
        onSetPlanificationVisibility={onSetPlanificationVisibility}
        planVersions={planVersions}
        planVersionsLoading={planVersionsLoading}
        planVersionsChanging={activatePlanMutation.isPending || createPlanMutation.isPending}
        planVersionsError={activatePlanMutation.isError || createPlanMutation.isError}
        onSelectPlan={onSelectPlan}
        onCreatePlan={onCreatePlan}
        onBack={onBack}
        // F2 editor
        editMode={editMode}
        editLoading={editLoading}
        onToggleEdit={() => setEditMode((prev) => !prev)}
        onCreateMacro={onCreateMacro}
        onDeleteMacro={onDeleteMacro}
        onCreateMeso={onCreateMeso}
        onDeleteMeso={onDeleteMeso}
        onCreateMicro={onCreateMicro}
        onDeleteMicro={onDeleteMicro}
        // F3 modales
        onEditMacro={onEditMacro}
        onEditMeso={onEditMeso}
        onEditMicro={onEditMicro}
      />

      {/* F3: modales de edición (portal fuera del view) */}
      <EditMacrocycleModal
        open={editingMacro !== null}
        onOpenChange={(open) => {
          if (!open) setEditingMacro(null);
        }}
        initialData={editingMacro}
        submitting={updateMacroMutation.isPending}
        submitError={updateMacroMutation.isError}
        onSubmit={(macroId, patch) =>
          updateMacroMutation.mutate(
            { macroId, body: patch },
            { onSuccess: () => setEditingMacro(null) },
          )
        }
      />

      <EditMesocycleModal
        open={editingMeso !== null}
        onOpenChange={(open) => {
          if (!open) setEditingMeso(null);
        }}
        initialData={editingMeso?.meso ?? null}
        submitting={updateMesoMutation.isPending}
        submitError={updateMesoMutation.isError}
        onSubmit={(mesoId, patch) => {
          if (!editingMeso) return;
          updateMesoMutation.mutate(
            { macroId: editingMeso.macroId, mesoId, body: patch },
            { onSuccess: () => setEditingMeso(null) },
          );
        }}
      />

      <EditMicrocycleModal
        open={editingMicro !== null}
        onOpenChange={(open) => {
          if (!open) setEditingMicro(null);
        }}
        initialData={editingMicro?.micro ?? null}
        submitting={updateMicroMutation.isPending}
        submitError={updateMicroMutation.isError}
        onSubmit={(microId, patch) => {
          if (!editingMicro) return;
          updateMicroMutation.mutate(
            {
              macroId: editingMicro.macroId,
              mesoId: editingMicro.mesoId,
              microId,
              body: patch,
            },
            { onSuccess: () => setEditingMicro(null) },
          );
        }}
      />
    </>
  );
}
