'use client';

// Pestaña "Trayecto" del editor de sesión: mismo contenido que el modal de detalle de
// actividad del calendario (CMP-SessionDetailTrayectoTab), no un placeholder.

import { SessionDetailTrayectoTab } from '@/features/planning/calendar';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { defaultSportColor } from '@/shared/sports-catalog';

export function SessionTracksTab() {
  const sportId = useSessionEditorStore((s) => s.draft.sportId);
  return <SessionDetailTrayectoTab sportColor={defaultSportColor(sportId)} />;
}
