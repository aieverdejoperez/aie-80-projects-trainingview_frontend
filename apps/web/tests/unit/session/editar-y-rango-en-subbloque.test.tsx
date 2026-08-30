// Dos huecos que Laurent cazó mirando la pantalla, y que ninguna prueba veía.
//
//  1. «me parece que falta poder añadir la opción de rango dentro de otro subbloque».
//     Cierto: `AddVariantControl` vive dentro de `NodeWorkSet`, y `TreeNode` sólo pintaba
//     `NodeWorkSet` para un grupo **si ya tenía variaciones**. Una Ronda que repite pero
//     todavía sin rangos no enseñaba el control que crea el primero: huevo y gallina.
//     Es la misma clase de fallo que `session-block-card.tsx` ya había arreglado para el
//     nodo cabecera (`puedeAnadirRango`) y que nunca llegó a los nodos anidados.
//
//  2. «no dejarte cosas como poder editar todo fácilmente… o editarlo otra vez completo».
//     Cada dato se retocaba con su popover, pero no había forma de reabrir el paso ENTERO.
//
// Lo que se protege es el EFECTO, no la forma del botón: que el control exista donde antes
// no existía, y que reabrir traiga los valores puestos — un formulario que se abriera en
// blanco pasaría cualquier prueba que sólo mirara que el botón se pinta.

import { SessionBlockTree } from '@/components/sesiones/session-block-tree';
import { SessionNodeCreateForm } from '@/components/sesiones/session-node-create-form';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { noop } from '@/tests/shared/noop';
import { renderWithProviders, screen } from '@/tests/shared/render';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

function nodo(parcial: Partial<V6ExerciseNode>): V6ExerciseNode {
  return {
    id: 'n1',
    level: 0,
    kind: 'exercise',
    ...parcial,
  } as V6ExerciseNode;
}

describe('«Añadir rango» dentro de un subbloque', () => {
  beforeEach(() => {
    useSessionEditorStore.getState().reset();
    useSessionEditorStore.getState().resetBlocks();
  });

  it('una Ronda que REPITE y aún no tiene rangos ofrece crear el primero', () => {
    // El caso exacto que faltaba: `3x` con series dentro y CERO variaciones.
    const ronda = nodo({
      id: 'ronda-1',
      multiplier: '3x',
      children: [nodo({ id: 'hijo-1', level: 1, volume: '100m' })],
    });

    renderWithProviders(<SessionBlockTree blockId="b1" nodes={[ronda]} sportId="swimming" />);

    expect(screen.getByRole('button', { name: /Añadir rango/ })).toBeInTheDocument();
  });

  // CONTROL. Sin esto, pintar «Añadir rango» SIEMPRE haría pasar el caso de arriba sin
  // haber arreglado nada: partir en rangos sólo tiene sentido en algo que repite.
  it('una Ronda que NO repite no ofrece rangos (control)', () => {
    const grupo = nodo({
      id: 'grupo-1',
      volume: '400m',
      children: [nodo({ id: 'hijo-1', level: 1, volume: '100m' })],
    });

    renderWithProviders(<SessionBlockTree blockId="b1" nodes={[grupo]} sportId="swimming" />);

    expect(screen.queryByRole('button', { name: /Añadir rango/ })).not.toBeInTheDocument();
  });
});

describe('Reabrir un paso ENTERO trae sus valores', () => {
  beforeEach(() => {
    useSessionEditorStore.getState().reset();
    useSessionEditorStore.getState().resetBlocks();
  });

  const paso = nodo({
    id: 'paso-1',
    multiplier: '4x',
    volume: '100m',
    zone: 'Z3',
    style: 'Crol',
    material: ['Palas'],
    pace: "1'35/100",
    rest: { mode: 'd', value: "30''" },
  });

  it('el formulario nace CON los datos del paso, no en blanco', () => {
    renderWithProviders(
      <SessionNodeCreateForm
        blockId="b1"
        parentNodeId={null}
        sportId="swimming"
        nodeToEdit={paso}
        onDone={noop}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Editar paso' })).toBeInTheDocument();
    expect(screen.getByLabelText('Volumen')).toHaveValue('100');
    expect(screen.getByLabelText('Descanso')).toHaveValue("30''");
    expect(screen.getByLabelText('Repeticiones')).toHaveValue('4');
    // La zona elegida se marca, no se pierde.
    expect(screen.getByRole('button', { name: /^Z3/ })).toHaveAttribute('aria-pressed', 'true');
    // Y el material que ya tenía sigue marcado.
    expect(screen.getByRole('button', { name: 'Palas' })).toHaveAttribute('aria-pressed', 'true');
  });

  // CONTROL del control: sin `nodeToEdit` el MISMO componente sale vacío. Si saliera lleno
  // en los dos casos, la prueba de arriba no estaría midiendo la precarga.
  it('sin nodo que editar, el mismo formulario sale vacío (control)', () => {
    renderWithProviders(
      <SessionNodeCreateForm blockId="b1" parentNodeId={null} sportId="swimming" onDone={noop} />,
    );

    expect(screen.queryByRole('heading', { name: 'Editar paso' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Nuevo paso' })).toBeInTheDocument();
    expect(screen.getByLabelText('Descanso')).toHaveValue('');
    expect(screen.getByRole('button', { name: /^Z3/ })).toHaveAttribute('aria-pressed', 'false');
  });

  it('guardar ESCRIBE ENCIMA del paso, no crea otro', async () => {
    const user = userEvent.setup();
    const store = useSessionEditorStore.getState();
    store.addBlock('mainset');
    const blockId = useSessionEditorStore.getState().draft.blocks.at(-1)?.id ?? '';
    store.addNode(blockId, null, { ...paso, id: undefined } as never);
    const creado = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === blockId)
      ?.nodes?.[0];
    expect(creado).toBeDefined();
    if (!creado) return;

    renderWithProviders(
      <SessionNodeCreateForm
        blockId={blockId}
        parentNodeId={null}
        sportId="swimming"
        nodeToEdit={creado}
        onDone={noop}
      />,
    );

    await user.clear(screen.getByLabelText('Volumen'));
    await user.type(screen.getByLabelText('Volumen'), '200');
    await user.tab();
    await user.click(screen.getByRole('button', { name: /Guardar cambios/ }));

    const nodos = useSessionEditorStore
      .getState()
      .draft.blocks.find((b) => b.id === blockId)?.nodes;
    // UNO, no dos: si «editar» llamara a `addNode` habría dos pasos y esto lo caza.
    expect(nodos).toHaveLength(1);
    expect(nodos?.[0]?.volume).toBe('200m');
    // Y lo que no se tocó sigue ahí.
    expect(nodos?.[0]?.zone).toBe('Z3');
  });
});
