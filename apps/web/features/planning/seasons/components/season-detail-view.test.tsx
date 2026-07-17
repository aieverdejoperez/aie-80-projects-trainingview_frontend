import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';
import { PlanDetailResponseSchema } from '../api/contracts/plan-detail.contract';
import fixture from '../api/mocks/fixtures/plan-detail.json';
import { SeasonDetailView } from './season-detail-view';
import type { SeasonDetailViewProps } from './season-detail-view-props';

const planning = PlanDetailResponseSchema.parse(fixture);

function makeProps(overrides: Partial<SeasonDetailViewProps> = {}): SeasonDetailViewProps {
  return {
    planning,
    loading: false,
    error: false,
    visibilityLoading: false,
    visibilityError: false,
    visibilityChanging: false,
    onToggleVisibility: vi.fn(),
    onBack: vi.fn(),
    ...overrides,
  };
}

describe('SeasonDetailView — visibilidad', () => {
  it('muestra Privada para una temporada privada', () => {
    renderWithProviders(<SeasonDetailView {...makeProps({ visibility: { isPublic: false } })} />);
    expect(screen.getByText('Privada')).toBeInTheDocument();
  });

  it('muestra Pública para una temporada pública', () => {
    renderWithProviders(<SeasonDetailView {...makeProps({ visibility: { isPublic: true } })} />);
    expect(screen.getByText('Pública')).toBeInTheDocument();
  });

  it('bloquea el control mientras el cambio está en curso', () => {
    renderWithProviders(
      <SeasonDetailView
        {...makeProps({
          visibility: { isPublic: false },
          visibilityChanging: true,
        })}
      />,
    );
    expect(screen.getByRole('button', { name: 'Cambiar' })).toBeDisabled();
  });

  it('muestra el error de consulta aunque no exista un valor recibido', () => {
    renderWithProviders(<SeasonDetailView {...makeProps({ visibilityError: true })} />);
    expect(screen.getByRole('alert')).toHaveTextContent('No se pudo guardar la visibilidad.');
  });

  it('permite alternar el valor confirmado', async () => {
    const user = userEvent.setup();
    const onToggleVisibility = vi.fn();
    renderWithProviders(
      <SeasonDetailView {...makeProps({ visibility: { isPublic: false }, onToggleVisibility })} />,
    );
    await user.click(screen.getByRole('button', { name: 'Cambiar' }));
    expect(onToggleVisibility).toHaveBeenCalledOnce();
  });
});
