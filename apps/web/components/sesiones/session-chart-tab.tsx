'use client';

// Pestaña "Gráfica" del editor de sesión. Reutiliza el MISMO componente que el modal de
// detalle de actividad del calendario (CMP-SessionDetailGraficaTab) en lugar del
// placeholder "próximamente" que había aquí: el contenido de estas pestañas es el del
// modal, y duplicarlo garantizaría que las dos copias se separen con el tiempo.
//
// `session` es opcional en ese componente: sin DTO de detalle muestra su propio estado
// vacío. Cuando el editor disponga del detalle basta con pasárselo.

import { SessionDetailGraficaTab } from '@/features/planning/calendar';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { defaultSportColor } from '@/shared/sports-catalog';

export function SessionChartTab() {
  const sportId = useSessionEditorStore((s) => s.draft.sportId);
  return <SessionDetailGraficaTab sportColor={defaultSportColor(sportId)} />;
}
