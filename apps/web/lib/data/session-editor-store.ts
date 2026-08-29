'use client';

// SIKU Session Editor — Zustand store.
// Estado en cliente: draft + chat + UI flags. La integración real con backend
// se hace via lib/api/contracts/r012-siku.contract.ts (opcional, post-MSW).

import { create } from 'zustand';
import { emptyDraft } from './session-editor-mocks';
import type { SessionDraft } from './session-editor-types';
import {
  type VolumeFamily,
  computeTotalAmount,
  computeTotalMeters,
  unitFamilyOf,
} from './session-volume';

// Slices
import { createBlocksSlice } from './session-editor/blocks-slice';
import { createChatSlice } from './session-editor/chat-slice';
import { createHeaderSlice } from './session-editor/header-slice';
import type { SessionEditorState } from './session-editor/store-types';
import { createUISlice } from './session-editor/ui-slice';

export type { SessionEditorState };

export const useSessionEditorStore = create<SessionEditorState>((...a) => ({
  ...createUISlice(...a),
  ...createHeaderSlice(...a),
  ...createBlocksSlice(...a),
  ...createChatSlice(...a),

  // RootSlice:
  draft: emptyDraft(),

  hydrate: (session) =>
    a[0]((s) => ({
      ...s,
      draft: {
        ...session,
        // El hilo SIKU no persiste todavía en el backend (R11 · fuera de alcance):
        // el recurso llega SIEMPRE con `chat` vacío y no debe borrar la conversación
        // en curso del panel.
        chat: session.chat.length > 0 ? session.chat : s.draft.chat,
      },
      selectedNodeId: null,
    })),

  reset: () =>
    a[0]({
      draft: emptyDraft(),
      activeTab: 'training',
      isChatOpen: true,
      isLibraryOpen: false,
    }),
}));

// Selectores derivados (memoizables fuera del store).
// Pesos canónicos TV (alineados con BLM/Coggan Carga por zona).
const LOAD_PER_MIN_BY_ZONE: Record<string, number> = {
  Z1: 0.5,
  Z2: 0.85,
  Z3: 1.2,
  Z4: 1.6,
  Z5: 2.1,
};

/** Rótulo de "cuánto trabajo hay" según la familia de unidad del deporte de la sesión. */
const VOLUME_LABEL_BY_FAMILY: Record<VolumeFamily, string> = {
  distance: 'Distancia',
  time: 'Duración total',
  reps: 'Volumen',
};

export function selectTotals(draft: SessionDraft): {
  distanceM: number;
  durationMin: number;
  blocksCount: number;
  load: number;
  /**
   * Total de `volume` en la unidad base del deporte de la sesión (metros para
   * natación/running/ciclismo, minutos para movilidad, repeticiones para fuerza).
   * `distanceM` se queda tal cual para quien ya lo consume asumiendo natación; esto es
   * lo mismo generalizado — ver `unitFamilyOf`/`computeTotalAmount` en `session-volume.ts`.
   */
  volumeAmount: number;
  volumeFamily: VolumeFamily;
  volumeLabel: string;
} {
  const family = unitFamilyOf(draft.sportId);
  let distanceM = 0;
  let volumeAmount = 0;
  let durationMin = 0;
  let load = 0;
  for (const b of draft.blocks) {
    // La distancia se DERIVA del árbol V6 cuando existe. `distance_m` es un campo
    // guardado que envejece en cuanto se edita la estructura, y era la razón de que
    // la cabecera dijera 3.9 km mientras los bloques sumaban 3.55 km. Solo se usa
    // como respaldo para los bloques legacy que aún no tienen `nodes`.
    distanceM += b.nodes?.length
      ? b.nodes.reduce((acc, node) => acc + computeTotalMeters(node), 0)
      : (b.distance_m ?? 0);
    volumeAmount += b.nodes?.length
      ? b.nodes.reduce((acc, node) => acc + computeTotalAmount(node, family), 0)
      : family === 'distance'
        ? (b.distance_m ?? 0)
        : 0;
    const dur = b.duration_min ?? 0;
    durationMin += dur;
    if (b.intensity) load += dur * (LOAD_PER_MIN_BY_ZONE[b.intensity] ?? 1);
  }
  return {
    distanceM,
    durationMin,
    blocksCount: draft.blocks.length,
    load: Math.round(load),
    volumeAmount,
    volumeFamily: family,
    volumeLabel: VOLUME_LABEL_BY_FAMILY[family],
  };
}
