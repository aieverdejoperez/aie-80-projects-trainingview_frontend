// Spinner — covers sizes, accessibility (role/aria-label), and className passthrough.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Spinner } from './spinner';

describe('Spinner', () => {
  it('renderiza con props default (size md, aria-label "Cargando", role status)', () => {
    renderWithProviders(<Spinner />);
    const spinner = screen.getByRole('status');
    expect(spinner).toBeInTheDocument();
    expect(spinner).toHaveAttribute('aria-label', 'Cargando');
    expect(spinner.getAttribute('class')).toContain('h-5');
    expect(spinner.getAttribute('class')).toContain('w-5');
    expect(spinner.getAttribute('class')).toContain('animate-spin');
  });

  it('aplica la clase de tamaño sm', () => {
    renderWithProviders(<Spinner size="sm" />);
    const spinner = screen.getByRole('status');
    expect(spinner.getAttribute('class')).toContain('h-4');
    expect(spinner.getAttribute('class')).toContain('w-4');
  });

  it('aplica la clase de tamaño md', () => {
    renderWithProviders(<Spinner size="md" />);
    const spinner = screen.getByRole('status');
    expect(spinner.getAttribute('class')).toContain('h-5');
    expect(spinner.getAttribute('class')).toContain('w-5');
  });

  it('aplica la clase de tamaño lg', () => {
    renderWithProviders(<Spinner size="lg" />);
    const spinner = screen.getByRole('status');
    expect(spinner.getAttribute('class')).toContain('h-6');
    expect(spinner.getAttribute('class')).toContain('w-6');
  });

  it('permite personalizar el aria-label', () => {
    renderWithProviders(<Spinner aria-label="Procesando pago" />);
    const spinner = screen.getByRole('status');
    expect(spinner).toHaveAttribute('aria-label', 'Procesando pago');
    expect(screen.getByLabelText('Procesando pago')).toBe(spinner);
  });

  it('fusiona className personalizado preservando las clases base', () => {
    renderWithProviders(<Spinner className="text-red-500" />);
    const spinner = screen.getByRole('status');
    const classes = spinner.getAttribute('class') ?? '';
    expect(classes).toContain('text-red-500');
    expect(classes).toContain('animate-spin');
    expect(classes).toContain('h-5');
  });

  it('expone role="status" para tecnologías asistivas', () => {
    renderWithProviders(<Spinner />);
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
});
