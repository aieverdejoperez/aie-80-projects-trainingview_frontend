'use client';

import { useSubject } from '@/lib/coaching/use-subject';
import { useEffect, useState } from 'react';
import type {
  MacrocycleCreator,
  MesocycleCreator,
  MicrocycleCreator,
  Session,
} from './api/contracts/planning-creator.contract';
import { PlanningCreatorSchema } from './api/contracts/planning-creator.contract';
import { useActivePlanQuery, useUpdatePlanMutation } from './api/queries';
import { fitPlanningWithinRange, proposeCycleCreation, proposeCycleUpdate } from './cycle-timeline';
import { useActiveSeason } from './season-store';
import { usePlanningCreatorStore } from './store';

export type PlanningSyncStatus = 'loading' | 'saving' | 'saved' | 'warning' | 'error';

export interface PlanningPersistence {
  status: PlanningSyncStatus;
  error: string | null;
  savePlan: (options?: { isAutoSave?: boolean }) => Promise<void>;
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
  createSession: (
    macroId: string,
    mesoId: string,
    microId: string,
    dayId: string,
    defaultDisciplineId?: string,
  ) => void;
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
  const hydratePlanning = usePlanningCreatorStore((state) => state.hydratePlanning);
  const setClean = usePlanningCreatorStore((state) => state.setClean);

  // Local mutators
  const addLocalMacrocycle = usePlanningCreatorStore((state) => state.addMacrocycle);
  const updateLocalMacrocycle = usePlanningCreatorStore((state) => state.updateMacrocycle);
  const removeLocalMacrocycle = usePlanningCreatorStore((state) => state.removeMacrocycle);

  const addLocalMesocycle = usePlanningCreatorStore((state) => state.addMesocycle);
  const updateLocalMesocycle = usePlanningCreatorStore((state) => state.updateMesocycle);
  const removeLocalMesocycle = usePlanningCreatorStore((state) => state.removeMesocycle);

  const addLocalMicrocycle = usePlanningCreatorStore((state) => state.addMicrocycle);
  const updateLocalMicrocycle = usePlanningCreatorStore((state) => state.updateMicrocycle);
  const removeLocalMicrocycle = usePlanningCreatorStore((state) => state.removeMicrocycle);

  const addLocalSession = usePlanningCreatorStore((state) => state.addSession);
  const updateLocalSession = usePlanningCreatorStore((state) => state.updateSession);
  const removeLocalSession = usePlanningCreatorStore((state) => state.removeSession);

  const [lastError, setLastError] = useState<string | null>(null);
  const [lastWarning, setLastWarning] = useState<string | null>(null);

  // DE QUIÉN es el plan que se está editando (`lib/coaching/subject.ts`). Sale de la URL,
  // que es donde el carril escribe la selección; sin sujeto es el del propio usuario y
  // todo se comporta exactamente como siempre.
  //
  // Con sujeto GRUPO se pasa la temporada VACÍA para dejar la query deshabilitada: no
  // existe "el plan" de 42 personas, y pedirlo sería un error de red en cada montaje de
  // la pantalla. Qué se enseña en ese caso lo decide el container.
  const subject = useSubject();
  const activePlanQuery = useActivePlanQuery(subject.kind === 'group' ? '' : season.id, subject);
  // Solo se persiste contra ids confirmados por el servidor; nunca contra el id del store persistido
  const planId = activePlanQuery.data?.id ?? null;

  const updatePlan = useUpdatePlanMutation({ seasonId: season.id });

  const isSaving = updatePlan.isPending;

  useEffect(() => {
    if (!activePlanQuery.data) return;
    // No pisar ediciones locales sin guardar con un refetch
    if (usePlanningCreatorStore.getState().isDirty) return;
    hydratePlanning(PlanningCreatorSchema.parse(activePlanQuery.data));
  }, [activePlanQuery.data, hydratePlanning]);

  const fail = (error: unknown) => setLastError(errorMessage(error));
  const begin = () => {
    setLastError(null);
    setLastWarning(null);
  };

  const applyLocalCascades = (result: ReturnType<typeof proposeCycleCreation>) => {
    if (!result.ok) {
      setLastWarning(result.message);
      return false;
    }
    // Update bounds based on cascades locally
    for (const adjustment of result.cascades) {
      if (adjustment.level === 'macro') {
        updateLocalMacrocycle(adjustment.cycleId!, {
          start_date: adjustment.start_date,
          end_date: adjustment.end_date,
        });
      } else if (adjustment.level === 'meso') {
        updateLocalMesocycle(adjustment.macroId!, adjustment.cycleId!, {
          start_date: adjustment.start_date,
          end_date: adjustment.end_date,
        });
      } else if (adjustment.level === 'micro') {
        updateLocalMicrocycle(adjustment.macroId!, adjustment.mesoId!, adjustment.cycleId!, {
          start_date: adjustment.start_date,
          end_date: adjustment.end_date,
        });
      }
    }
    return true;
  };

  const savePlan = async (options?: { isAutoSave?: boolean }) => {
    begin();
    if (!planId) {
      if (!options?.isAutoSave) {
        setLastError('La planificación aún no está sincronizada.');
      }
      return;
    }
    try {
      const { active: currentState } = usePlanningCreatorStore.getState();
      const sessionsWithoutDiscipline = currentState.macrocycles.flatMap((macro) =>
        macro.mesocycles.flatMap((meso) =>
          meso.microcycles.flatMap((micro) =>
            micro.days.flatMap((day) =>
              day.sessions.filter((session) => !session.sport_discipline_id),
            ),
          ),
        ),
      );
      if (sessionsWithoutDiscipline.length > 0) {
        if (!options?.isAutoSave) {
          window.alert(
            `⚠️ No se puede guardar\n\nHay ${sessionsWithoutDiscipline.length} sesión(es) sin modalidad asignada.\n\nSolución: Revisa los días y asegúrate de seleccionar una modalidad en cada sesión antes de guardar (busca el selector en color rojo).`,
          );
        }
        return; // Abort silently without error banner
      }

      const fitted = fitPlanningWithinRange(
        currentState,
        season.start_date ?? activePlanQuery.data?.start_date ?? currentState.start_date,
        season.end_date ?? activePlanQuery.data?.end_date ?? currentState.end_date,
      );
      if (!fitted.ok) {
        if (!options?.isAutoSave) {
          window.alert(`⚠️ No se puede guardar\n\n${fitted.message}`);
        }
        return; // Abort silently
      }
      const planningToSave = fitted.planning;
      const response = await updatePlan.mutateAsync({
        planId,
        body: {
          name: planningToSave.name,
          start_date: planningToSave.start_date,
          end_date: planningToSave.end_date,
          macrocycles: planningToSave.macrocycles,
        },
      });
      // preserveHistory: el guardado sincroniza ids/casacadas del servidor pero
      // NO borra los stacks de undo/redo (bug: tras el autosave ya no se podía
      // volver atrás).
      hydratePlanning(PlanningCreatorSchema.parse(response), {
        preserveHistory: true,
      });
      setClean();
    } catch (error) {
      fail(error);
      throw error;
    }
  };

  // Auto-save periódico cada 60 segundos si hay cambios sin guardar
  useEffect(() => {
    const timer = setInterval(() => {
      const { isDirty: dirty } = usePlanningCreatorStore.getState();
      if (dirty && !updatePlan.isPending) {
        savePlan({ isAutoSave: true }).catch(() => {});
      }
    }, 60000);
    return () => clearInterval(timer);
  }, [updatePlan.isPending, planId]);

  // Guardar al cambiar de ruta/sección si hay cambios pendientes
  useEffect(() => {
    return () => {
      const { active: current, isDirty: dirty } = usePlanningCreatorStore.getState();
      // El closure captura un planId antiguo: no guardar el árbol de otro plan sobre él
      if (dirty && current.id === planId) {
        savePlan({ isAutoSave: true }).catch(() => {});
      }
    };
  }, [planId]);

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

    savePlan,

    createMacrocycle: () => {
      begin();
      const planning = usePlanningCreatorStore.getState().active;
      const result = proposeCycleCreation(planning, 'macro');
      if (applyLocalCascades(result)) {
        addLocalMacrocycle();
      }
    },

    updateMacrocycle: (macroId, patch) => {
      begin();
      const planning = usePlanningCreatorStore.getState().active;
      if (patch.start_date || patch.end_date) {
        const result = proposeCycleUpdate(planning, 'macro', macroId, patch);
        applyLocalCascades(result);
      }
      updateLocalMacrocycle(macroId, patch);
    },

    deleteMacrocycle: (macroId) => {
      begin();
      removeLocalMacrocycle(macroId);
    },

    createMesocycle: (macroId) => {
      begin();
      const planning = usePlanningCreatorStore.getState().active;
      const result = proposeCycleCreation(planning, 'meso', { macroId });
      if (applyLocalCascades(result)) {
        addLocalMesocycle(macroId);
      }
    },

    updateMesocycle: (macroId, mesoId, patch) => {
      begin();
      const planning = usePlanningCreatorStore.getState().active;
      if (patch.start_date || patch.end_date) {
        const result = proposeCycleUpdate(planning, 'meso', mesoId, patch, {
          macroId,
        });
        applyLocalCascades(result);
      }
      updateLocalMesocycle(macroId, mesoId, patch);
    },

    deleteMesocycle: (macroId, mesoId) => {
      begin();
      removeLocalMesocycle(macroId, mesoId);
    },

    createMicrocycle: (macroId, mesoId) => {
      begin();
      const planning = usePlanningCreatorStore.getState().active;
      const result = proposeCycleCreation(planning, 'micro', {
        macroId,
        mesoId,
      });
      if (applyLocalCascades(result)) {
        addLocalMicrocycle(macroId, mesoId);
      }
    },

    updateMicrocycle: (macroId, mesoId, microId, patch) => {
      begin();
      const planning = usePlanningCreatorStore.getState().active;
      if (patch.start_date || patch.end_date) {
        const result = proposeCycleUpdate(planning, 'micro', microId, patch, {
          macroId,
          mesoId,
        });
        applyLocalCascades(result);
      }
      updateLocalMicrocycle(macroId, mesoId, microId, patch);
    },

    deleteMicrocycle: (macroId, mesoId, microId) => {
      begin();
      removeLocalMicrocycle(macroId, mesoId, microId);
    },

    createSession: (macroId, mesoId, microId, dayId, defaultDisciplineId?: string) => {
      begin();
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
        sport_discipline_id: defaultDisciplineId,
      };

      addLocalSession(macroId, mesoId, microId, dayId, optimisticSession);
    },

    updateSession: (macroId, mesoId, microId, dayId, sessionId, patch) => {
      begin();
      updateLocalSession(macroId, mesoId, microId, dayId, sessionId, patch);
    },

    deleteSession: (macroId, mesoId, microId, dayId, sessionId) => {
      begin();
      removeLocalSession(macroId, mesoId, microId, dayId, sessionId);
    },
  };
}
