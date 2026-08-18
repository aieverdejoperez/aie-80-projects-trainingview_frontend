import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';
import type { ActivityVisibilityResponse } from '../api/contracts/activity-visibility.contract';
import { ActivityVisibilityControl } from './activity-visibility-control';

const labels = {
  inherit: 'Heredar',
  public: 'Pública',
  private: 'Privada',
  loading: 'Cargando visibilidad…',
  saving: 'Guardando…',
  error: 'No se pudo guardar la visibilidad.',
  label: 'Visibilidad de la actividad',
  origin: {
    activity: 'Actividad',
    planification: 'Planificación',
    season: 'Temporada',
    safe_default: 'Contexto incompleto',
  },
  safeDefault: 'Privacidad segura: no se puede publicar.',
};

function renderControl(overrides: Partial<Parameters<typeof ActivityVisibilityControl>[0]> = {}) {
  const visibility: ActivityVisibilityResponse = {
    activityId: 'activity-1',
    configuredIsPublic: null,
    effectiveIsPublic: false,
    resolvedFrom: 'season',
  };
  return renderWithProviders(
    <ActivityVisibilityControl
      visibility={visibility}
      loading={false}
      error={false}
      changing={false}
      labels={labels}
      onChange={vi.fn()}
      {...overrides}
    />,
  );
}

describe('ActivityVisibilityControl', () => {
  it.each([
    [null, false, 'inherit'],
    [null, true, 'inherit'],
    [true, true, 'public'],
    [false, false, 'private'],
  ])(
    'muestra la configuración y el resultado efectivo',
    (configuredIsPublic, effectiveIsPublic, value) => {
      renderControl({
        visibility: {
          activityId: 'activity-1',
          configuredIsPublic,
          effectiveIsPublic,
          resolvedFrom: configuredIsPublic === null ? 'season' : 'activity',
        },
      });
      expect(screen.getByRole('combobox')).toHaveValue(value);
    },
  );

  it('emite Heredar, Pública y Privada', async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderControl({ onChange });
    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'public');
    await user.selectOptions(select, 'private');
    await user.selectOptions(select, 'inherit');
    expect(onChange.mock.calls).toEqual([[true], [false], [null]]);
  });

  it('bloquea la mutación y conserva el último valor confirmado ante error', () => {
    renderControl({
      changing: true,
      error: true,
      visibility: {
        activityId: 'activity-1',
        configuredIsPublic: true,
        effectiveIsPublic: true,
        resolvedFrom: 'activity',
      },
    });
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByRole('combobox')).toHaveValue('public');
    expect(screen.getByRole('alert')).toHaveTextContent(labels.error);
  });

  it('muestra privado seguro y deshabilita Pública en safe_default', () => {
    renderControl({
      visibility: {
        activityId: 'activity-1',
        configuredIsPublic: null,
        effectiveIsPublic: false,
        resolvedFrom: 'safe_default',
      },
    });
    expect(screen.getByRole('option', { name: 'Pública' })).toBeDisabled();
    expect(screen.getByRole('alert')).toHaveTextContent(labels.safeDefault);
  });
});
