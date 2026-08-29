import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';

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

const confirmedVisibility: ActivityVisibilityResponse = {
  activityId: 'activity-1',
  configuredIsPublic: null,
  effectiveIsPublic: false,
  resolvedFrom: 'season',
};

let rejectMutation: (() => void) | undefined;

function LoadingAndMutationHarness() {
  const confirmed = useRef(confirmedVisibility);
  const [visibility, setVisibility] = useState<ActivityVisibilityResponse | undefined>();
  const [loading, setLoading] = useState(true);
  const [changing, setChanging] = useState(false);
  const [error, setError] = useState(false);

  const load = () => {
    setLoading(false);
    setVisibility(confirmed.current);
  };

  const onChange = (value: boolean | null) => {
    setError(false);
    setChanging(true);
    setVisibility({
      ...confirmed.current,
      configuredIsPublic: value,
      effectiveIsPublic: value ?? false,
      resolvedFrom: value === null ? 'season' : 'activity',
    });

    void new Promise<never>((_, reject) => {
      rejectMutation = () => reject(new Error('save failed'));
    }).catch(() => {
      setVisibility(confirmed.current);
      setChanging(false);
      setError(true);
    });
  };

  return (
    <>
      <ActivityVisibilityControl
        visibility={visibility}
        loading={loading}
        error={error}
        changing={changing}
        labels={labels}
        onChange={onChange}
      />
      <button type="button" onClick={load}>
        Cargar
      </button>
      <button type="button" onClick={() => rejectMutation?.()}>
        Rechazar
      </button>
    </>
  );
}

describe('ActivityVisibilityControl mutation states', () => {
  it('renders loading and read error states without exposing a stale selector', () => {
    function ErrorHarness() {
      return (
        <ActivityVisibilityControl
          loading={false}
          error
          changing={false}
          labels={labels}
          onChange={() => undefined}
        />
      );
    }

    renderWithProviders(<ErrorHarness />);
    expect(screen.getByRole('alert')).toHaveTextContent(labels.error);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  it('keeps the selector locked during mutation and rolls back after rejection', async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoadingAndMutationHarness />);

    expect(screen.getByText(labels.loading)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cargar' }));

    const select = screen.getByRole('combobox');
    await user.selectOptions(select, 'public');
    expect(select).toBeDisabled();
    expect(select).toHaveValue('public');
    expect(screen.getByText(labels.saving)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Rechazar' }));

    await waitFor(() => {
      expect(select).not.toBeDisabled();
      expect(select).toHaveValue('inherit');
      expect(screen.getByRole('alert')).toHaveTextContent(labels.error);
    });
  });
});
