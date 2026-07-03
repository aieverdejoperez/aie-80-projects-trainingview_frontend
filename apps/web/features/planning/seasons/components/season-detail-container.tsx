'use client';

// season-detail-container.tsx — wiring del DETALLE de temporada (F1c lectura + F2 editor + F3 modales).
//
// F1c: cablea usePlanningDetailQuery y pasa el planning al SeasonDetailView.
// F2: gestiona editMode local + hooks granulares de ciclo (crear/borrar).
// F3: estado para los tres modales de edición (macrociclo, mesociclo, microciclo)
//     + hooks de update (PATCH). Los modales se montan aquí (fuera del view — la view
//     es pura y no puede importar de api/).

import { ROUTES } from '@/lib/routes/gen';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import type { Macrocycle, Mesocycle, Microcycle } from '../api/contracts/_shared';
import {
  useCreateMacrocycleMutation,
  useCreateMesocycleMutation,
  useCreateMicrocycleMutation,
  useDeleteMacrocycleMutation,
  useDeleteMesocycleMutation,
  useDeleteMicrocycleMutation,
  usePlanningDetailQuery,
  useUpdateMacrocycleMutation,
  useUpdateMesocycleMutation,
  useUpdateMicrocycleMutation,
} from '../api/queries';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { usePlanningCreatorStore } from '../store';
import { EditMacrocycleModal } from './edit-macrocycle-modal';
import { EditMesocycleModal } from './edit-mesocycle-modal';
import { EditMicrocycleModal } from './edit-microcycle-modal';
import { SeasonDetailView } from './season-detail-view';
import type { CreateMacroArgs, CreateMesoArgs, CreateMicroArgs } from './season-detail-view-props';

export function SeasonDetailContainer({ id }: { id: string }) {
  const router = useRouter();
  const { data, isPending, isError } = usePlanningDetailQuery(id);
  const [editMode, setEditMode] = useState(false);
  // Slug de la temporada activa del creator para el back a /season/<slug>/seasons.
  const creatorActiveId = usePlanningCreatorStore((s) => s.active.id);
  const creatorActiveName = usePlanningCreatorStore((s) => s.active.name);

  // ── Hooks de ciclo F2 — crear / borrar ──────────────────────────────────
  const createMacroMutation = useCreateMacrocycleMutation({ planningId: id });
  const deleteMacroMutation = useDeleteMacrocycleMutation({ planningId: id });
  const createMesoMutation = useCreateMesocycleMutation({ planningId: id });
  const deleteMesoMutation = useDeleteMesocycleMutation({ planningId: id });
  const createMicroMutation = useCreateMicrocycleMutation({ planningId: id });
  const deleteMicroMutation = useDeleteMicrocycleMutation({ planningId: id });

  // ── Hooks de ciclo F3 — actualizar (PATCH) ───────────────────────────────
  const updateMacroMutation = useUpdateMacrocycleMutation({ planningId: id });
  const updateMesoMutation = useUpdateMesocycleMutation({ planningId: id });
  const updateMicroMutation = useUpdateMicrocycleMutation({ planningId: id });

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
    router.push(
      withSeasonSlug(
        ROUTES.app.season.bySeason.seasons(),
        buildSeasonSlug({ id: creatorActiveId, name: creatorActiveName }),
      ),
    );

  // ── Callbacks F2 (crear / borrar) ───────────────────────────────────────
  const onCreateMacro = (args: CreateMacroArgs) =>
    createMacroMutation.mutate({
      body: {
        name: args.name,
        start_date: args.start_date,
        end_date: args.end_date,
        objectives: '',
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
