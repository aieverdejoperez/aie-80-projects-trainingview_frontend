// figma-frame: R012.C001
// session-editor-view-props.ts — contrato visual de la pantalla SESSIONS (editor SIKU).
//
// Vive en su propio archivo (no inline en el view) para que un re-export de Figma
// regenere `session-editor-view.tsx` sin pisar este contrato. Lo enforce el guard B10 de
// boundaries:audit cuando el view lleva el marcador `// figma-frame:`.
//
// El view es puro: recibe estos campos y emite eventos; nunca toca store ni api/.
// El tipo rico EditorTab vive en lib/data/session-editor-types (capa de dominio del
// editor, no api/).

import type { TopologicalZone } from "@/features/performance/api/contracts/physiological-profile.contract";
import type { ProgrammingSessionPlanSnapshot } from "@/features/planning/programming/api/contracts/programming-view.contract";
import type { EditorTab } from "@/lib/data/session-editor-types";

/** Estado del fetch del contrato GET training-sessions/{id} (capa API-ready). */
export type SessionApiSync = "idle" | "loading" | "ready" | "error";

export interface SessionEditorViewProps {
	/** Tab activa del panel derecho (training/activity/exercises/tracks/report). */
	activeTab: EditorTab;
	/** UI flags */
	isChatOpen: boolean;
	isLibraryOpen: boolean;
	/** Estado del contrato GET training-sessions/{id} (MSW en dev, backend real con flag). */
	apiSync: SessionApiSync;
	/** Copy del fallo cuando `apiSync === 'error'` (404 session_not_found, etc.). */
	apiErrorMessage?: string;
	sessionPlan?: ProgrammingSessionPlanSnapshot | null;
	/** Zonas del atleta (calculadas a partir del perfil) */
	topologicalBands?: TopologicalZone[];
}
