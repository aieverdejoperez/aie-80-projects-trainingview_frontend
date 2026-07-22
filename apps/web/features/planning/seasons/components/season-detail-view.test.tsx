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
    planificationVisibilityLoading: false,
    planificationVisibilityError: false,
    planificationVisibilityChanging: false,
    onSetPlanificationVisibility: vi.fn(),
    onBack: vi.fn(),
    ...overrides,
  };
}

describe('SeasonDetailView — visibilidad de planificación', () => {
  it('muestra el resultado efectivo junto a Heredar para una planificación heredada', () => {
    renderWithProviders(
      <SeasonDetailView
        {...makeProps({
          planificationVisibility: {
            planificationId: 'plan-1',
            configuredIsPublic: null,
            effectiveIsPublic: false,
          },
        })}
      />,
    );

    expect(screen.getByRole('combobox', { name: 'Visibilidad de la planificación' })).toHaveValue(
      'inherit',
    );
    expect(screen.getByRole('option', { name: 'Heredar (Privada)' })).toBeInTheDocument();
  });

  it.each([
    [true, 'public', 'Pública'],
    [false, 'private', 'Privada'],
  ])('muestra una excepción explícita %s', (configuredIsPublic, value, label) => {
    renderWithProviders(
      <SeasonDetailView
        {...makeProps({
          planificationVisibility: {
            planificationId: 'plan-1',
            configuredIsPublic,
            effectiveIsPublic: configuredIsPublic,
          },
        })}
      />,
    );

    expect(screen.getByRole('combobox', { name: 'Visibilidad de la planificación' })).toHaveValue(
      value,
    );
    expect(screen.getByRole('option', { name: label })).toBeInTheDocument();
  });
});
