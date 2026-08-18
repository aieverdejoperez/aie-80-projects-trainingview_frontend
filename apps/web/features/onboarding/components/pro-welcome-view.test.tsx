// Tests del view ProWelcomeView (R005.C001) — props mock directas, sin red.

import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { ProWelcomeView } from './pro-welcome-view';
import type { ProWelcomeViewProps } from './pro-welcome-view-props';

function makeProps(overrides: Partial<ProWelcomeViewProps> = {}): ProWelcomeViewProps {
  return {
    greeting: 'Marti',
    submitting: false,
    onStart: vi.fn(),
    onSkip: vi.fn(),
    ...overrides,
  };
}

describe('ProWelcomeView (R005.C001)', () => {
  it('renderiza saludo con nombre + progreso paso 1 de 8 + 4 value cards', () => {
    renderWithProviders(<ProWelcomeView {...makeProps()} />);
    expect(screen.getByRole('heading', { name: /Hola, Marti/i })).toBeInTheDocument();
    expect(screen.getByText(/Paso 1 de 8/i)).toBeInTheDocument();
    expect(screen.getByText('Gestiona tus deportistas')).toBeInTheDocument();
    expect(screen.getByText('SIKU AI diseña tus planes')).toBeInTheDocument();
    expect(screen.getByText('Cobra con Stripe Connect')).toBeInTheDocument();
    expect(screen.getByText('Analítica Train-Link')).toBeInTheDocument();
  });

  it('saludo sin nombre cuando greeting es null', () => {
    renderWithProviders(<ProWelcomeView {...makeProps({ greeting: null })} />);
    expect(screen.getByRole('heading', { name: /^Hola$/i })).toBeInTheDocument();
  });

  it('roadmap muestra los 8 pasos', () => {
    renderWithProviders(<ProWelcomeView {...makeProps()} />);
    expect(screen.getByText('Datos profesionales')).toBeInTheDocument();
    expect(screen.getByText('Invitar primer deportista')).toBeInTheDocument();
  });

  it('"Empezar configuración" dispara onStart', async () => {
    const user = userEvent.setup();
    const onStart = vi.fn();
    renderWithProviders(<ProWelcomeView {...makeProps({ onStart })} />);
    await user.click(screen.getByRole('button', { name: /Empezar configuración/i }));
    expect(onStart).toHaveBeenCalledOnce();
  });

  it('"Saltar por ahora" (topbar) dispara onSkip', async () => {
    const user = userEvent.setup();
    const onSkip = vi.fn();
    renderWithProviders(<ProWelcomeView {...makeProps({ onSkip })} />);
    await user.click(screen.getByRole('button', { name: /Saltar por ahora/i }));
    expect(onSkip).toHaveBeenCalledOnce();
  });
});
