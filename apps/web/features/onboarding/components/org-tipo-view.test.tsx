// Tests del view OrgTipoView (R006.C001) — props mock directas, sin red.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { OrgTipoView } from './org-tipo-view';
import type { OrgTipoViewProps } from './org-tipo-view-props';

function makeProps(overrides: Partial<OrgTipoViewProps> = {}): OrgTipoViewProps {
  return {
    selected: 'centro',
    submitting: false,
    onSelect: vi.fn(),
    onBack: vi.fn(),
    onContinue: vi.fn(),
    onSkip: vi.fn(),
    ...overrides,
  };
}

describe('OrgTipoView (R006.C001)', () => {
  it('renderiza heading + 4 org cards + progreso paso 1 de 6', () => {
    renderWithProviders(<OrgTipoView {...makeProps()} />);
    expect(
      screen.getByRole('heading', {
        name: /¿Qué tipo de organización estás creando\?/i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Paso 1 de 6/i)).toBeInTheDocument();
    expect(screen.getByText('Club deportivo')).toBeInTheDocument();
    expect(screen.getByText('Centro deportivo')).toBeInTheDocument();
    expect(screen.getByText('Academia formativa')).toBeInTheDocument();
    expect(screen.getByText('Federación / Asociación')).toBeInTheDocument();
  });

  it('marca aria-pressed en la card seleccionada', () => {
    renderWithProviders(<OrgTipoView {...makeProps({ selected: 'club' })} />);
    expect(
      screen.getByRole('button', { name: /Club deportivo/i, pressed: true }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Centro deportivo/i, pressed: false }),
    ).toBeInTheDocument();
  });

  it('click en una card dispara onSelect con su tipo', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderWithProviders(<OrgTipoView {...makeProps({ onSelect })} />);
    await user.click(screen.getByRole('button', { name: /Academia formativa/i }));
    expect(onSelect).toHaveBeenCalledWith('academia');
  });

  it('"Siguiente" dispara onContinue y "Anterior" dispara onBack', async () => {
    const user = userEvent.setup();
    const onContinue = vi.fn();
    const onBack = vi.fn();
    renderWithProviders(<OrgTipoView {...makeProps({ onContinue, onBack })} />);
    await user.click(screen.getByRole('button', { name: /^Siguiente$/i }));
    expect(onContinue).toHaveBeenCalledOnce();
    await user.click(screen.getByRole('button', { name: /^Anterior$/i }));
    expect(onBack).toHaveBeenCalledOnce();
  });
});
