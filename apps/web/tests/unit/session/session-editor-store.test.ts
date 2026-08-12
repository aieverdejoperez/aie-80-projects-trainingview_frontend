// Los dos fallos del borrador que la auditoría del editor sacó a la luz, fijados.
//
// Ninguno de los dos se ve al usarlos una vez: el de los ids necesita que borres un bloque
// antes de crear otro, y el del duplicado no se nota hasta que escribes encima de la copia.
// Por eso van con test y no con un vistazo.

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { beforeEach, describe, expect, it } from 'vitest';

function reset() {
  useSessionEditorStore.getState().resetBlocks();
}

describe('editor de sesión · ids de bloque', () => {
  beforeEach(reset);

  /**
   * El id salía de `blocks.length + 1`. Borrando uno y creando otro del mismo tipo, la
   * longitud vuelve al valor anterior y el id se REPITE. React empareja por key: dos
   * tarjetas con la misma key comparten estado, así que editas una y se mueve la otra.
   */
  it('no repite el id de un bloque aunque se borre uno por medio', () => {
    const store = useSessionEditorStore.getState();
    store.addBlock('warmup');
    const primero = useSessionEditorStore.getState().draft.blocks.at(-1);
    expect(primero).toBeDefined();

    useSessionEditorStore.getState().removeBlock(primero?.id ?? '');
    useSessionEditorStore.getState().addBlock('warmup');
    const segundo = useSessionEditorStore.getState().draft.blocks.at(-1);

    expect(segundo?.id).toBeDefined();
    expect(segundo?.id).not.toBe(primero?.id);
  });

  it('todos los ids de la sesión son únicos tras varias altas', () => {
    const store = useSessionEditorStore.getState();
    for (const kind of ['warmup', 'mainset', 'block', 'warmup'] as const) store.addBlock(kind);
    const ids = useSessionEditorStore.getState().draft.blocks.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('editor de sesión · duplicar un bloque', () => {
  beforeEach(reset);

  /**
   * El clon se hacía con spread superficial, así que apuntaba al MISMO array `nodes`. Tocar
   * la copia tocaba el original — y es el fallo más caro de "Duplicar", porque no se nota
   * hasta que ya has escrito encima.
   */
  it('el clon NO comparte el árbol con el original', () => {
    const conNodos = useSessionEditorStore
      .getState()
      .draft.blocks.find((b) => (b.nodes?.length ?? 0) > 0);
    expect(conNodos).toBeDefined();

    useSessionEditorStore.getState().duplicateBlock(conNodos?.id ?? '');
    const bloques = useSessionEditorStore.getState().draft.blocks;
    const idx = bloques.findIndex((b) => b.id === conNodos?.id);
    const clon = bloques[idx + 1];

    expect(clon).toBeDefined();
    expect(clon?.id).not.toBe(conNodos?.id);
    // Ni el array ni los nodos son el mismo objeto.
    expect(clon?.nodes).not.toBe(conNodos?.nodes);
    expect(clon?.nodes?.[0]).not.toBe(conNodos?.nodes?.[0]);
    expect(clon?.nodes?.[0]?.id).not.toBe(conNodos?.nodes?.[0]?.id);
  });

  it('editar un dato del clon no cambia el original', () => {
    const original = useSessionEditorStore
      .getState()
      .draft.blocks.find((b) => (b.nodes?.length ?? 0) > 0);
    const nodoOriginal = original?.nodes?.[0];
    const volumenAntes = nodoOriginal?.volume;

    useSessionEditorStore.getState().duplicateBlock(original?.id ?? '');
    const bloques = useSessionEditorStore.getState().draft.blocks;
    const clon = bloques[bloques.findIndex((b) => b.id === original?.id) + 1];
    const nodoClon = clon?.nodes?.[0];

    useSessionEditorStore
      .getState()
      .updateNodeField(clon?.id ?? '', nodoClon?.id ?? '', { volume: '9999m' });

    const despues = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === original?.id)
      ?.nodes?.[0];
    expect(despues?.volume).toBe(volumenAntes);
  });
});
