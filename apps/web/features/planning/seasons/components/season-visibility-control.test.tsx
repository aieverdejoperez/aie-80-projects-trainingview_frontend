import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';
import { SeasonVisibilityControl } from './season-visibility-control';
import { useSeasonVisibilityController } from './use-season-visibility';

vi.mock('./use-season-visibility', () => ({
  useSeasonVisibilityController: vi.fn(),
}));

const mockedController = vi.mocked(useSeasonVisibilityController);

type VisibilityState = ReturnType<typeof useSeasonVisibilityController>;

function arrange(overrides: Partial<VisibilityState> = {}) {
  const state: VisibilityState = {
    visibility: { seasonId: 'season-1', isPublic: false },
    visibilityLoading: false,
    visibilityError: false,
    visibilityChanging: false,
    visibilitySaved: false,
    onToggleVisibility: vi.fn(),
    ...overrides,
  };
  mockedController.mockReturnValue(state);
  return state;
}

describe('SeasonVisibilityControl — flujo normal de temporada', () => {
  it.each([
    [false, 'Privada'],
    [true, 'Pública'],
  ])('muestra %s según el último estado confirmado', (isPublic, label) => {
    arrange({ visibility: { seasonId: 'season-1', isPublic } });
    renderWithProviders(<SeasonVisibilityControl seasonId="season-1" />);
    expect(screen.getByRole('status')).toHaveTextContent(label);
  });

  it('bloquea el control durante la mutación', () => {
    arrange({ visibilityChanging: true });
    renderWithProviders(<SeasonVisibilityControl seasonId="season-1" />);
    expect(screen.getByRole('button', { name: 'Cambiar' })).toBeDisabled();
  });

  it('ejecuta el toggle y refleja el estado confirmado tras un PUT exitoso', async () => {
    const user = userEvent.setup();
    const onToggleVisibility = vi.fn();
    const initial = arrange({ onToggleVisibility });
    const { rerender } = renderWithProviders(<SeasonVisibilityControl seasonId="season-1" />);

    await user.click(screen.getByRole('button', { name: 'Cambiar' }));
    expect(onToggleVisibility).toHaveBeenCalledOnce();

    arrange({
      visibility: { seasonId: 'season-1', isPublic: true },
      visibilitySaved: true,
      onToggleVisibility,
    });
    rerender(<SeasonVisibilityControl seasonId="season-1" />);
    expect(screen.getByText('Pública')).toBeInTheDocument();
    expect(screen.getByText('Visibilidad actualizada.')).toBeInTheDocument();
    expect(initial.visibility?.isPublic).toBe(false);
  });

  it('mantiene el estado confirmado y muestra error ante un fallo', () => {
    arrange({
      visibility: { seasonId: 'season-1', isPublic: true },
      visibilityError: true,
    });
    renderWithProviders(<SeasonVisibilityControl seasonId="season-1" />);
    expect(screen.getByRole('status')).toHaveTextContent('Pública');
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar la visibilidad.');
  });

  it('muestra error de consulta sin inventar un estado', () => {
    arrange({ visibility: undefined, visibilityError: true });
    renderWithProviders(<SeasonVisibilityControl seasonId="season-1" />);
    expect(screen.queryByText('Pública')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar la visibilidad.');
  });
});
