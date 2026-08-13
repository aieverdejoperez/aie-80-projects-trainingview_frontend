import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';
import { PlanificationVisibilityControl } from './planification-visibility-control';

const labels = {
  inherit: 'Heredar',
  public: 'Pública',
  private: 'Privada',
  loading: 'Cargando visibilidad…',
  saving: 'Guardando…',
  error: 'No se pudo guardar la visibilidad.',
  label: 'Visibilidad de la planificación',
};

function renderControl(
  overrides: Partial<Parameters<typeof PlanificationVisibilityControl>[0]> = {},
) {
  return renderWithProviders(
    <PlanificationVisibilityControl
      visibility={{
        planificationId: 'plan-1',
        configuredIsPublic: null,
        effectiveIsPublic: false,
      }}
      loading={false}
      error={false}
      changing={false}
      labels={labels}
      onChange={vi.fn()}
      {...overrides}
    />,
  );
}

describe('PlanificationVisibilityControl', () => {
  it.each([
    [null, false, 'inherit'],
    [null, true, 'inherit'],
    [true, true, 'public'],
    [false, false, 'private'],
  ])(
    'muestra el valor confirmado y el efectivo',
    (configuredIsPublic, effectiveIsPublic, value) => {
      renderControl({
        visibility: {
          planificationId: 'plan-1',
          configuredIsPublic,
          effectiveIsPublic,
        },
      });
      expect(screen.getByRole('combobox')).toHaveValue(value);
      if (configuredIsPublic === null) {
        expect(screen.getByRole('option', { name: /Heredar/ })).toHaveTextContent(
          effectiveIsPublic ? 'Pública' : 'Privada',
        );
      }
    },
  );

  it('emite inherit, public y private según la selección', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderControl({ onChange });
    const select = screen.getByRole('combobox');

    await user.selectOptions(select, 'public');
    await user.selectOptions(select, 'private');
    await user.selectOptions(select, 'inherit');

    expect(onChange.mock.calls).toEqual([[true], [false], [null]]);
  });

  it('bloquea el control durante el guardado', () => {
    renderControl({ changing: true });
    expect(screen.getByRole('combobox')).toBeDisabled();
    expect(screen.getByText('Guardando…')).toBeInTheDocument();
  });

  it('conserva el último valor confirmado y muestra el error', () => {
    renderControl({
      visibility: {
        planificationId: 'plan-1',
        configuredIsPublic: true,
        effectiveIsPublic: true,
      },
      error: true,
    });
    expect(screen.getByRole('combobox')).toHaveValue('public');
    expect(screen.getByRole('alert')).toHaveTextContent(labels.error);
  });
});
