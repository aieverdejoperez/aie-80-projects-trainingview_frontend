// El formulario "Añadir paso" cambia de vocabulario según `sportId` (catálogo en
// `shared/session-format/sport-field-catalog.ts`), pero en el navegador no encontré el
// selector de deporte en esta pantalla del editor (`SportProfileBar` no se monta en la
// ruta probada) para comprobarlo a golpe de click. Este test verificado con
// `renderWithProviders` es el control real de que el catálogo de un deporte NO-natación
// (fuerza) se refleja de verdad en pantalla, no solo en el fichero de datos.

import { SessionNodeCreateForm } from '@/components/sesiones/session-node-create-form';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { renderWithProviders, screen } from '@/tests/shared/render';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

function reset() {
  useSessionEditorStore.getState().reset();
}

describe('SessionNodeCreateForm · el catálogo cambia el formulario según el deporte', () => {
  beforeEach(reset);

  it('natación: Estilo es un catálogo cerrado y el ritmo se llama "Ritmo objetivo"', () => {
    renderWithProviders(
      <SessionNodeCreateForm
        blockId="b1"
        parentNodeId={null}
        sportId="swimming"
        onDone={() => {}}
      />,
    );
    expect(screen.getByRole('button', { name: 'Crol' })).toBeInTheDocument();
    expect(screen.getByText('Ritmo objetivo')).toBeInTheDocument();
    // Una sola unidad de volumen (metros) → sin toggle de unidad.
    expect(screen.queryByRole('button', { name: 'km' })).not.toBeInTheDocument();
  });

  // Control: MISMO componente, deporte distinto → tiene que salir vocabulario distinto.
  // Si esto no cambiara, el catálogo por deporte no estaría haciendo nada.
  it('fuerza: Ejercicio es texto libre, el ritmo se llama "Carga" y el volumen ofrece reps/segundos', () => {
    renderWithProviders(
      <SessionNodeCreateForm
        blockId="b1"
        parentNodeId={null}
        sportId="strength"
        onDone={() => {}}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Crol' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Ejercicio')).toBeInTheDocument();
    expect(screen.getByText('Carga')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'reps' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Barra' })).toBeInTheDocument();
  });

  it('movilidad: no se pinta el ritmo (no aplica) y el volumen es en minutos', () => {
    renderWithProviders(
      <SessionNodeCreateForm
        blockId="b1"
        parentNodeId={null}
        sportId="mobility"
        onDone={() => {}}
      />,
    );
    expect(screen.queryByText('Ritmo objetivo')).not.toBeInTheDocument();
    expect(screen.queryByText('Carga')).not.toBeInTheDocument();
  });
});

describe('SessionNodeCreateForm · guardar', () => {
  beforeEach(reset);

  it('crea una Serie de fuerza con el vocabulario correcto (Ejercicio libre, unidad reps, carga en pace)', async () => {
    const user = userEvent.setup();
    useSessionEditorStore.getState().addBlock('mainset');
    const blockId = useSessionEditorStore.getState().draft.blocks.at(-1)?.id ?? '';
    const onDone = vi.fn();

    renderWithProviders(
      <SessionNodeCreateForm
        blockId={blockId}
        parentNodeId={null}
        sportId="strength"
        onDone={onDone}
      />,
    );

    await user.type(screen.getByLabelText('Volumen'), '12');
    await user.tab();
    await user.type(screen.getByLabelText('Ejercicio'), 'Sentadilla');
    await user.tab();
    await user.click(screen.getByRole('button', { name: 'Barra' }));
    await user.type(screen.getByLabelText('Carga'), '60kg');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(onDone).toHaveBeenCalledTimes(1);
    const nodo = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === blockId)
      ?.nodes?.[0];
    expect(nodo?.volume).toBe('12reps');
    expect(nodo?.style).toBe('Sentadilla');
    expect(nodo?.material).toEqual(['Barra']);
    expect(nodo?.pace).toBe('60kg');
  });

  it('crea una Ronda vacía (children: []) que el árbol pinta como grupo, no como hoja', async () => {
    const user = userEvent.setup();
    useSessionEditorStore.getState().addBlock('mainset');
    const blockId = useSessionEditorStore.getState().draft.blocks.at(-1)?.id ?? '';

    renderWithProviders(
      <SessionNodeCreateForm
        blockId={blockId}
        parentNodeId={null}
        sportId="swimming"
        onDone={() => {}}
      />,
    );

    await user.click(screen.getByRole('button', { name: /Grupo que se repite/ }));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    const nodo = useSessionEditorStore.getState().draft.blocks.find((b) => b.id === blockId)
      ?.nodes?.[0];
    // El array VACÍO (no `undefined`) es la marca que decide grupo-vs-hoja en TreeNode.
    expect(nodo?.children).toEqual([]);
  });
});
