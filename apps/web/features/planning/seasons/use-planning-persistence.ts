'use client';

import { useEffect, useState } from 'react';
import type {
  MacrocycleCreator,
  MesocycleCreator,
  MicrocycleCreator,
  Session,
} from './api/contracts/planning-creator.contract';
import { PlanningCreatorSchema } from './api/contracts/planning-creator.contract';
import {
  useActivePlanQuery,
  useApplyCycleScheduleMutation,
  useCreateSessionPlanMutation,
  useDeleteMacrocycleMutation,
  useDeleteMesocycleMutation,
  useDeleteMicrocycleMutation,
  useDeleteSessionPlanMutation,
  useUpdateMacrocycleMutation,
  useUpdateMesocycleMutation,
  useUpdateMicrocycleMutation,
  useUpdatePlanMutation,
  useUpdateSessionPlanMutation,
} from './api/queries';
import {
  type CycleContext,
  type CycleLevel,
  type TimelineMutationResult,
  proposeCycleCreation,
  proposeCycleUpdate,
} from './cycle-timeline';
import { useActiveSeason } from './season-store';
import { usePlanningCreatorStore } from './store';

export type PlanningSyncStatus = 'loading' | 'saving' | 'saved' | 'warning' | 'error';

export interface PlanningPersistence {
  status: PlanningSyncStatus;
  error: string | null;
  createMacrocycle: () => void;
  updateMacrocycle: (macroId: string, patch: Partial<MacrocycleCreator>) => void;
  deleteMacrocycle: (macroId: string) => void;
  createMesocycle: (macroId: string) => void;
  updateMesocycle: (macroId: string, mesoId: string, patch: Partial<MesocycleCreator>) => void;
  deleteMesocycle: (macroId: string, mesoId: string) => void;
  createMicrocycle: (macroId: string, mesoId: string) => void;
  updateMicrocycle: (
    macroId: string,
    mesoId: string,
    microId: string,
    patch: Partial<MicrocycleCreator>,
  ) => void;
  deleteMicrocycle: (macroId: string, mesoId: string, microId: string) => void;
  createSession: (macroId: string, mesoId: string, microId: string, dayId: string) => void;
  updateSession: (
    macroId: string,
    mesoId: string,
    microId: string,
    dayId: string,
    sessionId: string,
    patch: Partial<Session>,
  ) => void;
  deleteSession: (
    macroId: string,
    mesoId: string,
    microId: string,
    dayId: string,
    sessionId: string,
  ) => void;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'No se han podido guardar los cambios.';
}

export function usePlanningPersistence(): PlanningPersistence {
  const season = useActiveSeason();
  const active = usePlanningCreatorStore((state) => state.active);
  const hydratePlanning = usePlanningCreatorStore((state) => state.hydratePlanning);
  const updateLocalMacrocycle = usePlanningCreatorStore((state) => state.updateMacrocycle);
  const removeLocalMacrocycle = usePlanningCreatorStore((state) => state.removeMacrocycle);
  const updateLocalMesocycle = usePlanningCreatorStore((state) => state.updateMesocycle);
  const removeLocalMesocycle = usePlanningCreatorStore((state) => state.removeMesocycle);
  const updateLocalMicrocycle = usePlanningCreatorStore((state) => state.updateMicrocycle);
  const removeLocalMicrocycle = usePlanningCreatorStore((state) => state.removeMicrocycle);
  const addLocalSession = usePlanningCreatorStore((state) => state.addSession);
  const updateLocalSession = usePlanningCreatorStore((state) => state.updateSession);
  const removeLocalSession = usePlanningCreatorStore((state) => state.removeSession);
  const [lastError, setLastError] = useState<string | null>(null);
  const [lastWarning, setLastWarning] = useState<string | null>(null);

  const activePlanQuery = useActivePlanQuery(season.id);
  const planId = activePlanQuery.data?.id ?? active.id;
  const updateTree = useApplyCycleScheduleMutation({ planId, seasonId: season.id });
  const updateMacro = useUpdateMacrocycleMutation({ planId, seasonId: season.id });
  const deleteMacro = useDeleteMacrocycleMutation({ planId, seasonId: season.id });
  const updateMeso = useUpdateMesocycleMutation({ planId, seasonId: season.id });
  const deleteMeso = useDeleteMesocycleMutation({ planId, seasonId: season.id });
  const updateMicro = useUpdateMicrocycleMutation({ planId, seasonId: season.id });
  const deleteMicro = useDeleteMicrocycleMutation({ planId, seasonId: season.id });
  const updatePlan = useUpdatePlanMutation({ seasonId: season.id });
  const createSessionPlan = useCreateSessionPlanMutation({ planId, seasonId: season.id });
  const updateSessionPlan = useUpdateSessionPlanMutation({ planId, seasonId: season.id });
  const deleteSessionPlan = useDeleteSessionPlanMutation({ planId, seasonId: season.id });

  const mutations = [
    updateTree,
    updateMacro,
    deleteMacro,
    updateMeso,
    deleteMeso,
    updateMicro,
    deleteMicro,
    createSessionPlan,
    updateSessionPlan,
    deleteSessionPlan,
    updatePlan,
  ];
  const isSaving = mutations.some((mutation) => mutation.isPending);

  useEffect(() => {
    if (!activePlanQuery.data) return;
    hydratePlanning(PlanningCreatorSchema.parse(activePlanQuery.data));
  }, [activePlanQuery.data, hydratePlanning]);

  const fail = (error: unknown) => setLastError(errorMessage(error));
  const begin = () => {
    setLastError(null);
    setLastWarning(null);
  };
  const applyTimelineMutation = (
    result: TimelineMutationResult,
    level: CycleLevel,
    context: CycleContext = {},
  ) => {
    if (!result.ok) {
      setLastError(null);
      setLastWarning(result.message);
      return;
    }
    const previous = usePlanningCreatorStore.getState().active;
    const previousIds = new Set(
      level === 'macro'
        ? previous.macrocycles.map((cycle) => cycle.id)
        : level === 'meso'
          ? (previous.macrocycles
              .find((macro) => macro.id === context.macroId)
              ?.mesocycles.map((cycle) => cycle.id) ?? [])
          : (previous.macrocycles
              .find((macro) => macro.id === context.macroId)
              ?.mesocycles.find((meso) => meso.id === context.mesoId)
              ?.microcycles.map((cycle) => cycle.id) ?? []),
    );
    const proposedCycles =
      level === 'macro'
        ? result.planning.macrocycles
        : level === 'meso'
          ? (result.planning.macrocycles.find((macro) => macro.id === context.macroId)
              ?.mesocycles ?? [])
          : (result.planning.macrocycles
              .find((macro) => macro.id === context.macroId)
              ?.mesocycles.find((meso) => meso.id === context.mesoId)?.microcycles ?? []);
    const changed = proposedCycles.filter((cycle) => result.affectedIds.includes(cycle.id));
    begin();
    hydratePlanning(result.planning);
    // Los descendientes recortados por la propuesta se guardan ANTES que el
    // nivel mutado: encoger primero al hijo deja el árbol siempre consistente.
    const persistCascades = async () => {
      for (const adjustment of result.cascades) {
        const body = { start_date: adjustment.start_date, end_date: adjustment.end_date };
        if (adjustment.level === 'plan') {
          await updatePlan.mutateAsync({ planId, body });
          continue;
        }
        if (adjustment.level === 'macro') {
          await updateMacro.mutateAsync({
            macroId: adjustment.cycleId!,
            body,
          });
          continue;
        }
        if (adjustment.level === 'meso') {
          await updateMeso.mutateAsync({
            macroId: adjustment.macroId!,
            mesoId: adjustment.cycleId!,
            body,
          });
          continue;
        }
        await updateMicro.mutateAsync({
          macroId: adjustment.macroId!,
          mesoId: adjustment.mesoId ?? '',
          microId: adjustment.cycleId!,
          body,
        });
      }
    };
    const persistLevel = () =>
      updateTree.mutate(
        {
          level,
          macro_id: context.macroId,
          meso_id: context.mesoId,
          cycles: changed.map((cycle) => ({
            id: cycle.id,
            create: !previousIds.has(cycle.id),
            name: cycle.name,
            start_date: cycle.start_date,
            end_date: cycle.end_date,
            type: 'type' in cycle ? cycle.type : undefined,
            focus: 'focus' in cycle ? cycle.focus : undefined,
            objectives: 'objectives' in cycle ? cycle.objectives : undefined,
            notes: 'notes' in cycle ? cycle.notes : undefined,
            color: 'color' in cycle ? cycle.color : undefined,
            objective_id: 'objective_id' in cycle ? cycle.objective_id : undefined,
          })),
        },
        {
          onSuccess: (confirmed) => hydratePlanning(PlanningCreatorSchema.parse(confirmed)),
          onError: (error) => {
            hydratePlanning(previous);
            fail(error);
          },
        },
      );

    if (result.cascades.length === 0) {
      persistLevel();
      return;
    }
    void persistCascades().then(persistLevel, (error) => {
      hydratePlanning(previous);
      fail(error);
    });
  };

  return {
    status: activePlanQuery.isPending
      ? 'loading'
      : lastError
        ? 'error'
        : lastWarning
          ? 'warning'
          : isSaving
            ? 'saving'
            : 'saved',
    error: lastError ?? lastWarning,

    createMacrocycle: () => {
      const planning = usePlanningCreatorStore.getState().active;
      applyTimelineMutation(proposeCycleCreation(planning, 'macro'), 'macro');
    },

    updateMacrocycle: (macroId, patch) => {
      const planning = usePlanningCreatorStore.getState().active;
      if (!planning.macrocycles.some((macro) => macro.id === macroId)) return;
      if (patch.start_date || patch.end_date) {
        applyTimelineMutation(proposeCycleUpdate(planning, 'macro', macroId, patch), 'macro');
        return;
      }
      begin();
      updateLocalMacrocycle(macroId, patch);
      updateMacro.mutate(
        { macroId, body: patch },
        {
          onError: (error) => {
            hydratePlanning(planning);
            fail(error);
          },
        },
      );
    },

    deleteMacrocycle: (macroId) => {
      begin();
      deleteMacro.mutate(
        { macroId },
        { onSuccess: () => removeLocalMacrocycle(macroId), onError: fail },
      );
    },

    createMesocycle: (macroId) => {
      const planning = usePlanningCreatorStore.getState().active;
      applyTimelineMutation(proposeCycleCreation(planning, 'meso', { macroId }), 'meso', {
        macroId,
      });
    },

    updateMesocycle: (macroId, mesoId, patch) => {
      const planning = usePlanningCreatorStore.getState().active;
      if (patch.start_date || patch.end_date) {
        applyTimelineMutation(
          proposeCycleUpdate(planning, 'meso', mesoId, patch, { macroId }),
          'meso',
          { macroId },
        );
        return;
      }
      begin();
      updateLocalMesocycle(macroId, mesoId, patch);
      updateMeso.mutate(
        { macroId, mesoId, body: patch },
        {
          onError: (error) => {
            hydratePlanning(planning);
            fail(error);
          },
        },
      );
    },

    deleteMesocycle: (macroId, mesoId) => {
      begin();
      deleteMeso.mutate(
        { macroId, mesoId },
        { onSuccess: () => removeLocalMesocycle(macroId, mesoId), onError: fail },
      );
    },

    createMicrocycle: (macroId, mesoId) => {
      const planning = usePlanningCreatorStore.getState().active;
      applyTimelineMutation(proposeCycleCreation(planning, 'micro', { macroId, mesoId }), 'micro', {
        macroId,
        mesoId,
      });
    },

    updateMicrocycle: (macroId, mesoId, microId, patch) => {
      const planning = usePlanningCreatorStore.getState().active;
      if (patch.start_date || patch.end_date) {
        applyTimelineMutation(
          proposeCycleUpdate(planning, 'micro', microId, patch, { macroId, mesoId }),
          'micro',
          { macroId, mesoId },
        );
        return;
      }
      begin();
      updateLocalMicrocycle(macroId, mesoId, microId, patch);
      updateMicro.mutate(
        { macroId, mesoId, microId, body: patch },
        {
          onError: (error) => {
            hydratePlanning(planning);
            fail(error);
          },
        },
      );
    },

    deleteMicrocycle: (macroId, mesoId, microId) => {
      begin();
      deleteMicro.mutate(
        { macroId, mesoId, microId },
        {
          onSuccess: () => removeLocalMicrocycle(macroId, mesoId, microId),
          onError: fail,
        },
      );
    },

    createSession: (macroId, mesoId, microId, dayId) => {
      const planning = usePlanningCreatorStore.getState().active;
      const day = planning.macrocycles
        .find((macro) => macro.id === macroId)
        ?.mesocycles.find((meso) => meso.id === mesoId)
        ?.microcycles.find((micro) => micro.id === microId)
        ?.days.find((candidate) => candidate.id === dayId);
      if (!day) return;

      const optimisticSession: Session = {
        id: crypto.randomUUID(),
        name: `Sesión ${day.sessions.length + 1}`,
        type: 'endurance',
        duration_min: 60,
        intensity: 'moderate',
        description: '',
        category: 'sport',
        sport: planning.sport,
      };
      begin();
      addLocalSession(macroId, mesoId, microId, dayId, optimisticSession);
      createSessionPlan.mutate(
        {
          macroId,
          mesoId,
          microId,
          body: {
            name: optimisticSession.name,
            type: optimisticSession.type,
            date: day.date,
            duration_min: optimisticSession.duration_min,
            intensity: optimisticSession.intensity,
            description: optimisticSession.description,
            category: optimisticSession.category,
            sport: optimisticSession.sport,
          },
        },
        {
          onSuccess: (confirmed) =>
            updateLocalSession(macroId, mesoId, microId, dayId, optimisticSession.id, confirmed),
          onError: (error) => {
            removeLocalSession(macroId, mesoId, microId, dayId, optimisticSession.id);
            fail(error);
          },
        },
      );
    },

    updateSession: (macroId, mesoId, microId, dayId, sessionId, patch) => {
      const planning = usePlanningCreatorStore.getState().active;
      begin();
      updateLocalSession(macroId, mesoId, microId, dayId, sessionId, patch);
      updateSessionPlan.mutate(
        { macroId, mesoId, microId, sessionPlanId: sessionId, body: patch },
        {
          onSuccess: (confirmed) =>
            updateLocalSession(macroId, mesoId, microId, dayId, sessionId, confirmed),
          onError: (error) => {
            hydratePlanning(planning);
            fail(error);
          },
        },
      );
    },

    deleteSession: (macroId, mesoId, microId, dayId, sessionId) => {
      const planning = usePlanningCreatorStore.getState().active;
      begin();
      removeLocalSession(macroId, mesoId, microId, dayId, sessionId);
      deleteSessionPlan.mutate(
        { macroId, mesoId, microId, sessionPlanId: sessionId },
        {
          onError: (error) => {
            hydratePlanning(planning);
            fail(error);
          },
        },
      );
    },
  };
}
