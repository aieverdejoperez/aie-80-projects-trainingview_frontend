// Reabrir un paso y guardarlo SIN TOCAR NADA no puede cambiar lo que se ve.
//
// ─────────────────────────────────────────────────────────────────────────────
// LA REGRESIÓN QUE METÍ YO, Y POR QUÉ MI PROPIA PRUEBA NO LA VIO
//
// En el PR #412 la rama de edición de `SessionNodeCreateForm` manda SIEMPRE
// `children: [...hijosQueNoSonNota, ...(children ?? [])]`. Para un paso hoja sin nota eso
// vale `[]`, no `undefined`. Y `updateNodeField` es un merge plano, así que el nodo se queda
// con `children: []`.
//
// En el árbol, `esHoja` se decide con `node.children === undefined`. Con `[]` da **false**, así
// que el paso deja de pintarse como hoja y cae a la rama de GRUPO — donde la línea sólo se
// dibuja si tiene variantes o repite. **Un paso sin multiplicador desaparece de la pantalla**
// al reabrirlo y guardarlo sin cambiar nada.
//
// Mi prueba de entonces (`editar-y-rango-en-subbloque.test.tsx`) comprobaba el STORE:
// `nodos[0].volume === '200m'`. Y el store estaba bien — lo que se rompía era el render, que
// esa prueba no volvía a mirar. Verde con el bug vivo. Es exactamente el fallo que el
// `CLAUDE.md` del repo describe: *la prueba tiene que vivir en la capa donde el usuario lo
// nota*. Por eso ésta renderiza el árbol.

import { SessionBlockTree } from '@/components/sesiones/session-block-tree';
import { SessionNodeCreateForm } from '@/components/sesiones/session-node-create-form';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { noop } from '@/tests/shared/noop';
import { renderWithProviders, screen } from '@/tests/shared/render';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

function nodosDe(blockId: string) {
  return useSessionEditorStore.getState().draft.blocks.find((b) => b.id === blockId)?.nodes ?? [];
}

/** Crea un bloque con UN paso y devuelve `blockId` + el nodo ya materializado. */
function bloqueConUnPaso(paso: Partial<V6ExerciseNode>) {
  const store = useSessionEditorStore.getState();
  store.addBlock('mainset');
  const blockId = useSessionEditorStore.getState().draft.blocks.at(-1)?.id ?? '';
  store.addNode(blockId, null, { kind: 'exercise', ...paso } as never);
  const nodo = nodosDe(blockId)[0];
  if (!nodo) throw new Error('el paso no se creó');
  return { blockId, nodo };
}

describe('reabrir un paso y guardarlo sin tocar nada', () => {
  beforeEach(() => {
    useSessionEditorStore.getState().reset();
    useSessionEditorStore.getState().resetBlocks();
  });

  it('un paso SIN multiplicador sigue viéndose después de guardar', async () => {
    const user = userEvent.setup();
    const { blockId, nodo } = bloqueConUnPaso({ volume: '100m', zone: 'Z2' });

    // CONTROL: antes de guardar, el volumen SÍ se ve. Sin este control, la prueba no
    // distingue «se rompió al guardar» de «nunca se pintó».
    const antes = renderWithProviders(
      <SessionBlockTree blockId={blockId} nodes={nodosDe(blockId)} sportId="swimming" />,
    );
    expect(screen.getByText(/100m/)).toBeInTheDocument();
    antes.unmount();

    // Reabrir y guardar sin cambiar nada.
    const form = renderWithProviders(
      <SessionNodeCreateForm
        blockId={blockId}
        parentNodeId={null}
        sportId="swimming"
        nodeToEdit={nodo}
        onDone={noop}
      />,
    );
    await user.click(screen.getByRole('button', { name: /Guardar cambios/ }));
    form.unmount();

    // LO QUE IMPORTA: el árbol vuelto a pintar con el nodo ya guardado.
    renderWithProviders(
      <SessionBlockTree blockId={blockId} nodes={nodosDe(blockId)} sportId="swimming" />,
    );
    expect(
      screen.getByText(/100m/),
      'el paso ha desaparecido del árbol después de guardarlo sin tocar nada',
    ).toBeInTheDocument();
  });

  it('y no se convierte en un grupo: sigue sin hijos', async () => {
    const user = userEvent.setup();
    const { blockId, nodo } = bloqueConUnPaso({ volume: '100m' });

    renderWithProviders(
      <SessionNodeCreateForm
        blockId={blockId}
        parentNodeId={null}
        sportId="swimming"
        nodeToEdit={nodo}
        onDone={noop}
      />,
    );
    await user.click(screen.getByRole('button', { name: /Guardar cambios/ }));

    // `children: []` (en vez de `undefined`) es lo que lo convierte en grupo para el árbol.
    expect(nodosDe(blockId)[0]?.children).toBeUndefined();
  });

  it('si SÍ tiene nota, el hijo se crea con un id propio, no con uno fijo', async () => {
    const user = userEvent.setup();
    const { blockId, nodo } = bloqueConUnPaso({ volume: '100m' });

    renderWithProviders(
      <SessionNodeCreateForm
        blockId={blockId}
        parentNodeId={null}
        sportId="swimming"
        nodeToEdit={nodo}
        onDone={noop}
      />,
    );
    await user.type(screen.getByLabelText(/Nota/), 'Cuidado con el hombro');
    await user.tab();
    await user.click(screen.getByRole('button', { name: /Guardar cambios/ }));

    const hijos = nodosDe(blockId)[0]?.children ?? [];
    expect(hijos).toHaveLength(1);
    // El id literal `'note'` se repetiría en cada paso que llevara nota: dos nodos con el
    // mismo id en el mismo bloque hacen que `updateNodeField` y `removeNode` toquen los dos.
    expect(hijos[0]?.id).not.toBe('note');
    expect(hijos[0]?.text).toBe('Cuidado con el hombro');
  });

  it('convertir Serie en Ronda NO deja el volumen viejo colgando', async () => {
    const user = userEvent.setup();
    const { blockId, nodo } = bloqueConUnPaso({
      volume: '100m',
      multiplier: '4x',
      style: 'Crol',
    });

    renderWithProviders(
      <SessionNodeCreateForm
        blockId={blockId}
        parentNodeId={null}
        sportId="swimming"
        nodeToEdit={nodo}
        onDone={noop}
      />,
    );
    await user.click(screen.getByRole('button', { name: /^Ronda/ }));
    await user.click(screen.getByRole('button', { name: /Guardar grupo|Guardar cambios/ }));

    const guardado = nodosDe(blockId)[0];
    // Una Ronda no tiene volumen propio. Si se queda, sigue contando en los totales de la
    // cabecera y no hay forma de verlo en pantalla: la cifra miente en silencio.
    expect(guardado?.volume).toBeUndefined();
    expect(guardado?.style).toBeUndefined();
  });
});
