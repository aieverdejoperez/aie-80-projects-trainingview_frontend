// Los dos fallos del borrador que la auditoría del editor sacó a la luz, fijados.
//
// Ninguno de los dos se ve al usarlos una vez: el de los ids necesita que borres un bloque
// antes de crear otro, y el del duplicado no se nota hasta que escribes encima de la copia.
// Por eso van con test y no con un vistazo.

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { beforeEach, describe, expect, it } from 'vitest';

import { INITIAL_BLOCKS } from '@/lib/data/session-editor-mocks';

function reset() {
  useSessionEditorStore.getState().resetBlocks();
  // biome-ignore lint/suspicious/noExplicitAny: tests
  useSessionEditorStore.getState().applyGeneratedBlocks(INITIAL_BLOCKS as any);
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

describe('editor de sesión · renombrar un bloque', () => {
  beforeEach(reset);

  it('cambia SOLO el label del bloque indicado, ningún otro campo', () => {
    const store = useSessionEditorStore.getState();
    store.addBlock('block');
    const bloque = useSessionEditorStore.getState().draft.blocks.at(-1);

    store.renameBlock(bloque?.id ?? '', 'Técnica de pies');

    const despues = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === bloque?.id);
    expect(despues?.label).toBe('Técnica de pies');
    expect(despues?.kind).toBe(bloque?.kind);
    expect(despues?.id).toBe(bloque?.id);
  });
});

describe('editor de sesión · cambiar el tipo de un bloque', () => {
  beforeEach(reset);

  it('con el label todavía por defecto, lo actualiza al del tipo nuevo', () => {
    const store = useSessionEditorStore.getState();
    store.addBlock('block'); // label nace "Serie repetida" (BLOCK_KIND_LABEL['block'])

    const bloque = useSessionEditorStore.getState().draft.blocks.at(-1);
    store.changeBlockKind(bloque?.id ?? '', 'mainset');

    const despues = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === bloque?.id);
    expect(despues?.kind).toBe('mainset');
    expect(despues?.label).toBe('Bloque principal');
  });

  // Control: el MISMO cambio de tipo, pero con un label ya personalizado, tiene que
  // dejarlo intacto — si no, "cambiar tipo" borraría un nombre que el entrenador escribió.
  it('con el label ya personalizado, lo respeta', () => {
    const store = useSessionEditorStore.getState();
    store.addBlock('block');
    const bloque = useSessionEditorStore.getState().draft.blocks.at(-1);
    store.renameBlock(bloque?.id ?? '', 'Técnica de pies');

    store.changeBlockKind(bloque?.id ?? '', 'mainset');

    const despues = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === bloque?.id);
    expect(despues?.kind).toBe('mainset');
    expect(despues?.label).toBe('Técnica de pies');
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

describe('editor de sesión · añadir/borrar/mover/duplicar nodos', () => {
  beforeEach(reset);

  /**
   * `addBlock` deja `nodes: []` — antes de esto no había forma humana de poblarlo.
   * Control: el bloque tiene que pasar de 0 a 1 nodo, y ese nodo tiene que llevar
   * el id nuevo del contador (no uno fijo tipo "n-1" que colisionaría con otro alta).
   */
  it('añade un nodo en la raíz de un bloque vacío', () => {
    useSessionEditorStore.getState().addBlock('mainset');
    const bloque = useSessionEditorStore.getState().draft.blocks.at(-1);
    expect(bloque?.nodes).toHaveLength(0);

    useSessionEditorStore.getState().addNode(bloque?.id ?? '', null, {
      kind: 'exercise',
      volume: '400m',
      zone: 'Z2',
    });

    const despues = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === bloque?.id);
    expect(despues?.nodes).toHaveLength(1);
    expect(despues?.nodes?.[0]?.volume).toBe('400m');
    expect(despues?.nodes?.[0]?.level).toBe(1);
  });

  /**
   * El nieto (la Nota que cuelga de un paso nuevo) llega con un `level` de relleno del
   * formulario: no puede ser el real, porque depende de dónde acabe colgado el paso. Un
   * `cloneNode` que PRESERVA el `level` de entrada lo dejaría mal (ej. level 1 en vez de
   * 4). Control: el nieto tiene que salir en `padre.level + 1`, no en el que traía.
   */
  it('calcula el level del subárbol entero, no solo el de la raíz insertada', () => {
    const store = useSessionEditorStore.getState();
    const bloque = store.draft.blocks.find((b) => b.id === 'b-warmup');
    const ronda = bloque?.nodes?.[0]?.children?.[0]; // 'wu-1-r', level 2
    expect(ronda?.level).toBe(2);

    store.addNode(bloque?.id ?? '', ronda?.id ?? '', {
      kind: 'exercise',
      volume: '25m',
      // level de relleno deliberadamente incorrecto, para probar que el store lo ignora.
      children: [
        {
          id: 'placeholder',
          level: 1,
          kind: 'info',
          prefix: 'Nota',
          text: 'control',
        },
      ],
    });

    const hijoNuevo = useSessionEditorStore
      .getState()
      .draft.blocks.find((b) => b.id === 'b-warmup')
      ?.nodes?.[0]?.children?.[0]?.children?.at(-1);
    expect(hijoNuevo?.level).toBe(3);
    expect(hijoNuevo?.children?.[0]?.level).toBe(4);
    expect(hijoNuevo?.children?.[0]?.id).not.toBe('placeholder');
  });

  /**
   * `wu-1` (nivel 1) → `wu-1-r` (nivel 2, "ronda" con 3 hijos) es la anidación real de
   * `INITIAL_BLOCKS`. Añadir un hijo a `wu-1-r` tiene que colgar de ÉL, no de la raíz del
   * bloque, y su `level` tiene que salir calculado (3), no copiado del padre (2).
   */
  it('añade un nodo dentro de una ronda anidada, sin tocar sus hermanos', () => {
    const store = useSessionEditorStore.getState();
    const bloque = store.draft.blocks.find((b) => b.id === 'b-warmup');
    const ronda = bloque?.nodes?.[0]?.children?.[0];
    expect(ronda?.id).toBe('wu-1-r');
    const hijosAntes = ronda?.children?.length ?? 0;

    store.addNode(bloque?.id ?? '', ronda?.id ?? '', {
      kind: 'exercise',
      volume: '50m',
      style: 'Pull',
    });

    const rondaDespues = useSessionEditorStore
      .getState()
      .draft.blocks.find((b) => b.id === 'b-warmup')?.nodes?.[0]?.children?.[0];
    expect(rondaDespues?.children).toHaveLength(hijosAntes + 1);
    expect(rondaDespues?.children?.at(-1)?.volume).toBe('50m');
    expect(rondaDespues?.children?.at(-1)?.level).toBe(3);
  });

  it('borra un nodo y se lleva su subárbol entero', () => {
    const store = useSessionEditorStore.getState();
    store.removeNode('b-warmup', 'wu-1-r');
    const bloque = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === 'b-warmup');
    // La ronda y sus 3 hijos ('wu-1-a/b/c') desaparecen; no quedan huérfanos sueltos.
    expect(bloque?.nodes?.[0]?.children).toHaveLength(0);
  });

  it('mueve un nodo entre hermanos sin afectar a otros niveles', () => {
    const store = useSessionEditorStore.getState();
    store.moveNode('b-warmup', 'wu-1-b', -1);
    const hijos = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === 'b-warmup')
      ?.nodes?.[0]?.children?.[0]?.children;
    expect(hijos?.map((n) => n.id)).toEqual(['wu-1-b', 'wu-1-a', 'wu-1-c']);
  });

  /**
   * Mismo riesgo que `duplicateBlock`: si el clon comparte el array `children` con el
   * original, editar la copia editaría también el original.
   */
  it('duplica un nodo con hijos sin compartir el árbol con el original', () => {
    const store = useSessionEditorStore.getState();
    store.duplicateNode('b-warmup', 'wu-1-r');
    const hijosDelPadre = useSessionEditorStore
      .getState()
      .draft.blocks.find((b) => b.id === 'b-warmup')?.nodes?.[0]?.children;

    expect(hijosDelPadre).toHaveLength(2);
    const [original, clon] = hijosDelPadre ?? [];
    expect(clon?.id).not.toBe(original?.id);
    expect(clon?.children).not.toBe(original?.children);
    expect(clon?.children?.[0]?.id).not.toBe(original?.children?.[0]?.id);
    expect(clon?.children?.map((n) => n.volume)).toEqual(original?.children?.map((n) => n.volume));
  });
});
