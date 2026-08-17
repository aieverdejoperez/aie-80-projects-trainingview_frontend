// Frontend tool executor for SIKU's S3 surface — Plan Mutator (SIKU_SPEC.md §7.2/§9.2).
// Igual que `tool-bridge.ts` es el puente de S1 (session editor), este ejecuta los tools
// frontend de `plan_mutator`: leen/mutan el store de temporadas (usePlanningCreatorStore)
// en el navegador. Las mutaciones (update/add/remove) SIEMPRE pasan por confirmación del
// usuario (modal), como `session.apply_blocks`. `planning.get_state` es lectura pura y
// devuelve un árbol compacto (ids + lo mínimo para razonar) que el modelo usa para
// referenciar ids reales sin inflar el system prompt.

import {
  type PlanSessionPatchParsed,
  PlanningAddSessionInputSchema,
  PlanningRemoveSessionInputSchema,
  PlanningUpdateSessionInputSchema,
} from '@tv/siku-contracts';

export interface SikuFrontendToolEvent {
  id: string;
  name: string;
  input: unknown;
}

// ─── Snapshot compacto del plan que devuelve planning.get_state ──────────────
// No es el árbol completo del store: solo lo que el modelo necesita para razonar y
// direccionar mutaciones (ids + nombres/fechas + duración/intensidad de cada sesión).

export interface PlanStateSessionSnapshot {
  id: string;
  name: string;
  type: string;
  duration_min: number;
  intensity: string;
}
export interface PlanStateDaySnapshot {
  id: string;
  date: string;
  sessions: PlanStateSessionSnapshot[];
}
export interface PlanStateMicroSnapshot {
  id: string;
  name: string;
  focus: string;
  start_date: string;
  end_date: string;
  days: PlanStateDaySnapshot[];
}
export interface PlanStateMesoSnapshot {
  id: string;
  name: string;
  type: string;
  microcycles: PlanStateMicroSnapshot[];
}
export interface PlanStateMacroSnapshot {
  id: string;
  name: string;
  mesocycles: PlanStateMesoSnapshot[];
}
export interface PlanStateSnapshot {
  planning_id: string;
  name: string;
  sport?: string;
  start_date: string;
  end_date: string;
  macrocycles: PlanStateMacroSnapshot[];
}

/** Ids de posición de una sesión en el árbol (macro→meso→micro→day→session). */
export interface PlanSessionLocator {
  macroId: string;
  mesoId: string;
  microId: string;
  dayId: string;
  sessionId: string;
}
/** Ids de posición de un día (destino de add_session). */
export interface PlanDayLocator {
  macroId: string;
  mesoId: string;
  microId: string;
  dayId: string;
}

/** Resumen legible del cambio propuesto, para el modal de confirmación. */
export interface PlanChangeSummary {
  title: string;
  body: string;
}

export interface PlanToolBridgeDeps {
  /** Snapshot compacto de la temporada activa (para planning.get_state). */
  getPlanState: () => PlanStateSnapshot;
  updateSession: (loc: PlanSessionLocator, patch: PlanSessionPatchParsed) => void;
  /** Añade una sesión al día; si viene contenido, lo aplica a la sesión creada. */
  addSession: (loc: PlanDayLocator, session?: PlanSessionPatchParsed) => void;
  removeSession: (loc: PlanSessionLocator) => void;
  /** Muestra el modal de confirmación de una mutación; resuelve true si el usuario acepta. */
  requestConfirmation: (summary: PlanChangeSummary) => Promise<boolean>;
  navigate: (path: string) => void;
  /** Modal genérico info/confirm (nav.open_modal); resuelve true si confirma. */
  openInfoModal: (title: string, body: string) => Promise<boolean>;
  /**
   * [F1, SIKU_LEARNING_SPEC.md §2.1] Feedback capture de la decisión del usuario sobre
   * una mutación de plan: 'accepted' (confirmó) / 'rejected' (canceló). Fire-and-forget.
   */
  reportFeedback?: (kind: 'accepted' | 'rejected') => void;
}

function describePatch(patch: PlanSessionPatchParsed): string {
  const parts: string[] = [];
  if (patch.name !== undefined) parts.push(`nombre → «${patch.name}»`);
  if (patch.type !== undefined) parts.push(`tipo → ${patch.type}`);
  if (patch.duration_min !== undefined) parts.push(`duración → ${patch.duration_min} min`);
  if (patch.intensity !== undefined) parts.push(`intensidad → ${patch.intensity}`);
  if (patch.description !== undefined) parts.push('descripción actualizada');
  return parts.length > 0 ? parts.join(' · ') : 'sin cambios';
}

export async function executePlanTool(
  event: SikuFrontendToolEvent,
  deps: PlanToolBridgeDeps,
): Promise<unknown> {
  switch (event.name) {
    case 'planning.get_state': {
      // Lectura pura: devuelve el árbol compacto como tool_result (sin confirmación).
      return deps.getPlanState();
    }

    case 'planning.update_session': {
      const parsed = PlanningUpdateSessionInputSchema.safeParse(event.input);
      if (!parsed.success) return { error: 'invalid_input', issues: parsed.error.issues };
      const { macro_id, meso_id, micro_id, day_id, session_id, patch } = parsed.data;
      const confirmed = await deps.requestConfirmation({
        title: 'SIKU propone modificar una sesión',
        body: describePatch(patch),
      });
      if (!confirmed) {
        deps.reportFeedback?.('rejected');
        return { skipped: true };
      }
      deps.updateSession(
        {
          macroId: macro_id,
          mesoId: meso_id,
          microId: micro_id,
          dayId: day_id,
          sessionId: session_id,
        },
        patch,
      );
      deps.reportFeedback?.('accepted');
      return { applied: true };
    }

    case 'planning.add_session': {
      const parsed = PlanningAddSessionInputSchema.safeParse(event.input);
      if (!parsed.success) return { error: 'invalid_input', issues: parsed.error.issues };
      const { macro_id, meso_id, micro_id, day_id, session } = parsed.data;
      const confirmed = await deps.requestConfirmation({
        title: 'SIKU propone añadir una sesión',
        body: session ? describePatch(session) : 'nueva sesión por defecto (60 min, moderada)',
      });
      if (!confirmed) {
        deps.reportFeedback?.('rejected');
        return { skipped: true };
      }
      deps.addSession(
        {
          macroId: macro_id,
          mesoId: meso_id,
          microId: micro_id,
          dayId: day_id,
        },
        session,
      );
      deps.reportFeedback?.('accepted');
      return { applied: true };
    }

    case 'planning.remove_session': {
      const parsed = PlanningRemoveSessionInputSchema.safeParse(event.input);
      if (!parsed.success) return { error: 'invalid_input', issues: parsed.error.issues };
      const { macro_id, meso_id, micro_id, day_id, session_id } = parsed.data;
      const confirmed = await deps.requestConfirmation({
        title: 'SIKU propone eliminar una sesión',
        body: 'Se eliminará la sesión seleccionada del plan.',
      });
      if (!confirmed) {
        deps.reportFeedback?.('rejected');
        return { skipped: true };
      }
      deps.removeSession({
        macroId: macro_id,
        mesoId: meso_id,
        microId: micro_id,
        dayId: day_id,
        sessionId: session_id,
      });
      deps.reportFeedback?.('accepted');
      return { applied: true };
    }

    case 'nav.navigate': {
      const input = event.input as { path: string };
      deps.navigate(input.path);
      return null;
    }

    case 'nav.open_modal': {
      const input = event.input as { title: string; body: string };
      const confirmed = await deps.openInfoModal(input.title, input.body);
      return { confirmed };
    }

    default:
      return { error: `Unknown frontend tool: ${event.name}` };
  }
}
