'use client';

// seasons-container.tsx — wiring estable de la pantalla seasons (temporadas / planning board).
//
// Concentra la lógica: store zustand (planning activo + setters de macro/sport/mode/rango +
// rename) y el contrato GET planning/:id vía usePlanningDetailQuery (capa API-ready).
// Renderiza <SeasonsView/> (visual puro).
//
// Nota de migración (honestidad): el render rico (timeline Gantt, editor de columnas,
// gráfica, drag&drop, paneles reordenables) sigue alimentándose del store local
// (lib/data/planning-store → localStorage `tv:planning:v1`). El contrato actual
// (PlanningSchema en planning-detail.contract) es FRONTEND-FIRST: AppApi NO expone hoy
// endpoints de planning-detalle (solo `activities/*`), así que el hook se cablea como
// capa API-ready (expone apiSync) PERO el store sigue siendo la fuente de verdad de la
// edición del árbol. El swap store→contrato requiere que el backend (Pedro) implemente
// GET/PATCH planning/:id contra el shape del contrato — queda como finding, no se falsea
// aquí (no se pierde el árbol editable sustituyéndolo por la respuesta del mock).
//
// Además planning-list/create son schema-only (sin fn de llamada tipada) → no hay hook
// que cablear para el listado; el selector se alimenta del store (availablePlannings).

import type { PlanningMode, Sport } from '@/features/planning';
import { usePlanningStore } from '@/lib/data/planning-store';
import { usePlanningDetailQuery } from '../api/queries';
import { SeasonsView } from './seasons-view';
import type { SeasonsApiSync } from './seasons-view-props';

export function SeasonsContainer() {
  const planning = usePlanningStore((s) => s.active);
  const availablePlannings = usePlanningStore((s) => s.availablePlannings);
  const renamePlanning = usePlanningStore((s) => s.renamePlanning);
  const setSport = usePlanningStore((s) => s.setSport);
  const setMode = usePlanningStore((s) => s.setMode);
  const setRange = usePlanningStore((s) => s.setRange);
  const addMacrocycle = usePlanningStore((s) => s.addMacrocycle);

  // Capa API-ready: sincroniza el contrato GET planning/:id (MSW en dev). La respuesta
  // NO sustituye al store (ver nota de honestidad arriba); solo expone el estado del fetch.
  const planningApi = usePlanningDetailQuery(planning.id);
  const apiSync: SeasonsApiSync = !planning.id
    ? 'idle'
    : planningApi.isPending
      ? 'loading'
      : planningApi.isError
        ? 'error'
        : 'ready';

  return (
    <SeasonsView
      activeId={planning.id}
      activeName={planning.name}
      sport={planning.sport}
      mode={planning.mode}
      startDate={planning.start_date}
      endDate={planning.end_date}
      availablePlannings={availablePlannings}
      apiSync={apiSync}
      onAddMacrocycle={addMacrocycle}
      onRenamePlanning={renamePlanning}
      onSportChange={(s: Sport) => setSport(s)}
      onModeChange={(m: PlanningMode) => setMode(m)}
      onRangeChange={setRange}
    />
  );
}
