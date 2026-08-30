// "Variaciones por repetición" (1º-4º Z1 d./10''…) — el modelo YA las soportaba (SIKU las
// genera), pero no había ninguna forma humana de CREARLAS. Estos tests montan la tarjeta
// real (no solo el store) porque la parte nueva y arriesgada vive en el componente: decidir
// si cuelga el rango del envoltorio `info/Variación` que ya existe o si tiene que crearlo.

import { SessionBlockCard } from '@/components/sesiones/session-block-card';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { renderWithProviders, screen } from '@/tests/shared/render';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { INITIAL_BLOCKS } from '@/lib/data/session-editor-mocks';

function reset() {
  useSessionEditorStore.getState().reset();
  // biome-ignore lint/suspicious/noExplicitAny: tests
  useSessionEditorStore.getState().applyGeneratedBlocks(INITIAL_BLOCKS as any);
}

/** Vuelve a leer el bloque de la sesión de ejemplo tras cada acción — el store es la
 *  fuente de verdad, no lo que quedó pintado en el primer render. */
function bloque(id: string) {
  return useSessionEditorStore.getState().draft.blocks.find((b) => b.id === id);
}

function Harness({ blockId }: { blockId: string }) {
  const block = useSessionEditorStore((s) => s.draft.blocks.find((b) => b.id === blockId));
  if (!block) return null;
  return <SessionBlockCard block={block} index={0} total={1} />;
}

/**
 * Un bloque nuevo cuyo ÚNICO nodo (el que se promueve a cabecera de la tarjeta) repite
 * pero no tiene ningún rango todavía. Es el caso más común de verdad — "6×50m" recién
 * creado con "Añadir paso" — y el que descubrió el hueco huevo-y-gallina: el control que
 * crea el PRIMER rango de la cabecera solo se pintaba si ya había uno.
 */
function crearBloqueConCabeceraQueRepite(): string {
  // Dos lecturas FRESCAS de `getState()`, una por cada mutación: una referencia capturada
  // antes de `addBlock` sigue apuntando al array de bloques viejo (sin el nuevo), y
  // `addNode` habría escrito sobre el bloque equivocado (el último del array viejo).
  useSessionEditorStore.getState().addBlock('mainset');
  const blockId = useSessionEditorStore.getState().draft.blocks.at(-1)?.id ?? '';
  useSessionEditorStore.getState().addNode(blockId, null, {
    kind: 'exercise',
    multiplier: '6x',
    volume: '50m',
  });
  return blockId;
}

describe('Variaciones por repetición · crear, editar, eliminar', () => {
  beforeEach(reset);

  /**
   * El nodo cabecera ("6×50m") no tiene NINGÚN rango todavía: "Añadir rango" tiene que
   * crear el envoltorio `info/Variación` Y el primer rango en el mismo gesto, y el propio
   * control tiene que estar disponible SIN esperar a que ya exista una variación (huevo y
   * gallina — ver `puedeAnadirRango` en `session-block-card.tsx`).
   */
  it('crea el envoltorio Variación desde cero en el nodo cabecera de un bloque nuevo', async () => {
    const user = userEvent.setup();
    const blockId = crearBloqueConCabeceraQueRepite();
    renderWithProviders(<Harness blockId={blockId} />);

    const antes = bloque(blockId)?.nodes?.[0];
    expect(antes?.multiplier).toBe('6x');
    expect(antes?.children).toBeUndefined();

    await user.click(screen.getByRole('button', { name: 'Añadir rango' }));

    const despues = bloque(blockId)?.nodes?.[0];
    const wrapper = despues?.children?.find((c) => c.kind === 'info' && c.prefix === 'Variación');
    expect(wrapper).toBeDefined();
    expect(wrapper?.children).toHaveLength(1);
    expect(wrapper?.children?.[0]?.text).toBe('Nuevo rango');
  });

  it('el rango nuevo se ve y se puede editar (texto + zona) con un click', async () => {
    const user = userEvent.setup();
    const blockId = crearBloqueConCabeceraQueRepite();
    renderWithProviders(<Harness blockId={blockId} />);

    await user.click(screen.getByRole('button', { name: 'Añadir rango' }));
    await user.click(screen.getByText('Nuevo rango'));

    const campoTexto = screen.getByLabelText('Rango de repeticiones');
    await user.clear(campoTexto);
    await user.type(campoTexto, '1º-3º');
    await user.click(screen.getByRole('button', { name: 'Z4 · Umbral' }));

    const rango = bloque(blockId)?.nodes?.[0]?.children?.find(
      (c) => c.kind === 'info' && c.prefix === 'Variación',
    )?.children?.[0];
    expect(rango?.text).toBe('1º-3º');
    expect(rango?.zone).toBe('Z4');
  });

  /**
   * `m1-1` (12×100m) ya trae 3 rangos generados por SIKU. Un segundo "Añadir rango" tiene
   * que colgar del MISMO envoltorio, no crear uno nuevo en paralelo (dos envoltorios
   * `Variación` en el mismo nodo desdoblaría la tira de resumen del bloque).
   */
  it('un segundo rango se cuelga del envoltorio EXISTENTE, no crea uno paralelo', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Harness blockId="b-main-1" />);

    const antes = bloque('b-main-1')?.nodes?.[0];
    const wrappersAntes = antes?.children?.filter(
      (c) => c.kind === 'info' && c.prefix === 'Variación',
    );
    expect(wrappersAntes).toHaveLength(1);
    expect(wrappersAntes?.[0]?.children).toHaveLength(4); // Impares/Pares + 3 rangos

    await user.click(screen.getByRole('button', { name: 'Añadir rango' }));

    const despues = bloque('b-main-1')?.nodes?.[0];
    const wrappersDespues = despues?.children?.filter(
      (c) => c.kind === 'info' && c.prefix === 'Variación',
    );
    expect(wrappersDespues).toHaveLength(1); // sigue siendo UNO
    expect(wrappersDespues?.[0]?.children).toHaveLength(5);
  });

  it('eliminar un rango lo borra sin tocar a sus hermanos', async () => {
    const user = userEvent.setup();
    renderWithProviders(<Harness blockId="b-main-1" />);

    await user.click(screen.getByText('1º-4º'));
    await user.click(screen.getByRole('button', { name: 'Eliminar este rango' }));

    const wrapper = bloque('b-main-1')?.nodes?.[0]?.children?.find(
      (c) => c.kind === 'info' && c.prefix === 'Variación',
    );
    const textos = wrapper?.children?.map((c) => c.text);
    expect(textos).not.toContain('1º-4º');
    expect(textos).toEqual(['Impares Estilos / Pares Crol', '5º-10º', '11º-12º']);
  });
});
