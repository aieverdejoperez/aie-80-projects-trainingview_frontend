// PasswordMeter — cubre render default, las 4 variants, label override,
// hideLabel y attrs ARIA (role progressbar + valuenow).

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { PasswordMeter } from './password-meter';

describe('PasswordMeter', () => {
  it('renderiza con variant weak: 1 barra activa, label "Débil", aria-valuenow=1', () => {
    renderWithProviders(<PasswordMeter strength="weak" />);
    const meter = screen.getByRole('meter');
    expect(meter).toBeInTheDocument();
    expect(meter).toHaveAttribute('aria-valuemin', '0');
    expect(meter).toHaveAttribute('aria-valuemax', '4');
    expect(meter).toHaveAttribute('aria-valuenow', '1');
    expect(meter).toHaveAttribute('aria-label', 'Fuerza de contraseña');
    expect(meter).toHaveAttribute('data-strength', 'weak');
    expect(screen.getByText('Débil')).toBeInTheDocument();
    const activeBars = meter.querySelectorAll('[data-active="true"]');
    expect(activeBars.length).toBe(1);
  });

  it('variant fair: 2 barras activas, aria-valuenow=2', () => {
    renderWithProviders(<PasswordMeter strength="fair" />);
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '2');
    expect(meter.querySelectorAll('[data-active="true"]').length).toBe(2);
    expect(screen.getByText('Aceptable')).toBeInTheDocument();
  });

  it('variant good: 3 barras activas, aria-valuenow=3', () => {
    renderWithProviders(<PasswordMeter strength="good" />);
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '3');
    expect(meter.querySelectorAll('[data-active="true"]').length).toBe(3);
    expect(screen.getByText('Buena')).toBeInTheDocument();
  });

  it('variant strong: 4 barras activas, aria-valuenow=4', () => {
    renderWithProviders(<PasswordMeter strength="strong" />);
    const meter = screen.getByRole('meter');
    expect(meter).toHaveAttribute('aria-valuenow', '4');
    expect(meter.querySelectorAll('[data-active="true"]').length).toBe(4);
    expect(screen.getByText('Fuerte')).toBeInTheDocument();
  });

  it('permite override del label visible vía prop label', () => {
    renderWithProviders(<PasswordMeter strength="strong" label="Excelente" />);
    expect(screen.getByText('Excelente')).toBeInTheDocument();
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', 'Excelente');
  });

  it('hideLabel oculta el texto helper pero mantiene aria-valuetext con label semántico', () => {
    renderWithProviders(<PasswordMeter strength="good" hideLabel />);
    expect(screen.queryByText('Buena')).not.toBeInTheDocument();
    expect(screen.getByRole('meter')).toHaveAttribute('aria-valuetext', 'Buena');
  });

  it('permite personalizar aria-label', () => {
    renderWithProviders(<PasswordMeter strength="fair" aria-label="Robustez de tu password" />);
    expect(screen.getByRole('meter')).toHaveAttribute('aria-label', 'Robustez de tu password');
  });

  it('fusiona className personalizado preservando clases base del wrapper', () => {
    renderWithProviders(<PasswordMeter strength="weak" className="mt-4" />);
    const meter = screen.getByRole('meter');
    const classes = meter.getAttribute('class') ?? '';
    expect(classes).toContain('mt-4');
    expect(classes).toContain('flex');
    expect(classes).toContain('w-full');
  });
});
