// Pill v2 — cobertura render default + variantes/tonos + a11y + passthrough props.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Pill } from './pill';

describe('Pill', () => {
  it('renderiza el contenido textual con variant=solid + tone=primary por defecto', () => {
    renderWithProviders(<Pill>Performance</Pill>);
    const pill = screen.getByText('Performance');
    expect(pill).toBeInTheDocument();
    expect(pill).toHaveAttribute('role', 'status');
    expect(pill).toHaveAttribute('data-variant', 'solid');
    expect(pill).toHaveAttribute('data-tone', 'primary');
  });

  it('aplica la combinacion variant=outline + tone=danger', () => {
    renderWithProviders(
      <Pill variant="outline" tone="danger">
        Error
      </Pill>,
    );
    const pill = screen.getByText('Error');
    expect(pill).toHaveAttribute('data-variant', 'outline');
    expect(pill).toHaveAttribute('data-tone', 'danger');
  });

  it('aplica la combinacion variant=ghost + tone=neutral', () => {
    renderWithProviders(
      <Pill variant="ghost" tone="neutral">
        Borrador
      </Pill>,
    );
    const pill = screen.getByText('Borrador');
    expect(pill).toHaveAttribute('data-variant', 'ghost');
    expect(pill).toHaveAttribute('data-tone', 'neutral');
  });

  it('aplica forma pill via radius token v2 + uppercase', () => {
    renderWithProviders(<Pill>Pro</Pill>);
    const pill = screen.getByText('Pro');
    expect(pill.className).toContain('rounded-[var(--brand-v2-radius-pill)]');
    expect(pill.className).toContain('uppercase');
  });

  it('permite extender className sin perder estilos base', () => {
    renderWithProviders(<Pill className="custom-extra">Test</Pill>);
    expect(screen.getByText('Test')).toHaveClass('custom-extra');
  });

  it('soporta aria-label personalizado para iconos solos', () => {
    renderWithProviders(<Pill aria-label="Estado activo">●</Pill>);
    expect(screen.getByRole('status', { name: 'Estado activo' })).toBeInTheDocument();
  });

  it('permite override del role para casos no-status (ej. badge decorativo)', () => {
    renderWithProviders(
      <Pill role="presentation" aria-label="decorativo">
        x
      </Pill>,
    );
    const pill = screen.getByLabelText('decorativo');
    expect(pill).toHaveAttribute('role', 'presentation');
  });
});
