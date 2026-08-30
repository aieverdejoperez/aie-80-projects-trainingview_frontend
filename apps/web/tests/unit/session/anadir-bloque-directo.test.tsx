// «Añadir bloque» tiene que ser UN gesto.
//
// Laurent, con el HTML delante: *«este bloque al apretar no debería salir las fases de
// sesiones… debería salir directamente cómo hacer el bloque»*. Antes eran tres clics —
// abrir la rejilla de seis presets, elegir uno, y buscar «Añadir el primer paso» dentro
// de la caja vacía que salía.
//
// Lo que se protege aquí es exactamente eso, y NO la forma del botón: un test que
// comprobara que el botón se pinta pasaría igual con el botón muerto. Se comprueba el
// EFECTO (el bloque existe en el store, y su formulario está abierto en pantalla) y que
// los seis tipos siguen alcanzables, que es la mitad que se puede perder sin ruido.

import { SessionStructurePanel } from '@/components/sesiones/session-structure-panel';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { renderWithProviders, screen } from '@/tests/shared/render';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { blockKindLabel, nextBlockKind } from '@/components/sesiones/session-block-kind-presets';

function bloques() {
  return useSessionEditorStore.getState().draft.blocks;
}

describe('nextBlockKind · la escalera de una sesión', () => {
  it('sin bloques empieza por el calentamiento', () => {
    expect(nextBlockKind([])).toBe('warmup');
  });

  it('con calentamiento puesto, lo siguiente es el bloque principal', () => {
    expect(nextBlockKind(['warmup'])).toBe('mainset');
  });

  it('con calentamiento y principal, toca la vuelta a la calma', () => {
    expect(nextBlockKind(['warmup', 'mainset'])).toBe('cooldown');
  });

  // Control: a partir de la tercera fase vuelve a «bloque principal», que es lo único
  // que se repite de verdad. Si la escalera devolviera siempre lo mismo, los tres casos
  // de arriba pasarían igual y no estarían midiendo nada.
  it('con las tres fases puestas vuelve al principal, que es lo que se repite', () => {
    expect(nextBlockKind(['warmup', 'mainset', 'cooldown'])).toBe('mainset');
    expect(nextBlockKind(['warmup', 'mainset', 'cooldown', 'mainset'])).toBe('mainset');
  });

  it('el rótulo del botón sale del mismo catálogo que el desplegable', () => {
    expect(blockKindLabel('warmup')).toBe('Calentamiento');
    expect(blockKindLabel('rest')).toBe('Descanso');
  });
});

describe('El composer «Añadir bloque» · un clic construye', () => {
  beforeEach(() => {
    useSessionEditorStore.getState().reset();
    useSessionEditorStore.getState().resetBlocks();
  });

  it('un solo clic crea el bloque Y deja su primer paso abierto para escribir', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SessionStructurePanel />);

    expect(bloques()).toHaveLength(0);

    await user.click(screen.getByRole('button', { name: /^Añadir bloque/ }));

    // (a) el bloque existe de verdad en el store, con el tipo que anuncia el botón…
    expect(bloques()).toHaveLength(1);
    expect(bloques()[0]?.kind).toBe('warmup');

    // (b) …y el formulario del paso ya está en pantalla: ni un clic más.
    expect(screen.getByRole('heading', { name: 'Nuevo paso' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Guardar paso/ })).toBeInTheDocument();
  });

  it('el botón anuncia el tipo ANTES de pulsarlo, y el anuncio cambia con la sesión', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SessionStructurePanel />);

    expect(screen.getByText(/Calentamiento · el tipo se cambia dentro/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Añadir bloque/ }));

    // Control: si el rótulo fuese fijo, este segundo caso pasaría igual.
    expect(screen.getByText(/Bloque principal · el tipo se cambia dentro/)).toBeInTheDocument();
  });

  it('los seis tipos siguen alcanzables desde el desplegable, no se ha quitado ninguno', async () => {
    const user = userEvent.setup();
    renderWithProviders(<SessionStructurePanel />);

    await user.click(screen.getByRole('button', { name: 'Elegir otro tipo de bloque' }));

    for (const rotulo of [
      'Calentamiento',
      'Bloque principal',
      'Vuelta a la calma',
      'Serie repetida',
      'Descanso',
      'Nota',
    ]) {
      expect(
        screen.getAllByRole('button', { name: new RegExp(`^${rotulo}`) }).length,
      ).toBeGreaterThan(0);
    }

    // Y elegir uno del desplegable crea ESE, no el sugerido.
    await user.click(screen.getByRole('button', { name: /^Descanso Pausa entre bloques/ }));
    expect(bloques()).toHaveLength(1);
    expect(bloques()[0]?.kind).toBe('rest');
  });
});
