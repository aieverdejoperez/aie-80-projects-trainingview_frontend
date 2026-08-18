// BrandBadge — render default, variantes de tone, override de wordmark, accesibilidad.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { BrandBadge } from './brand-badge';

describe('BrandBadge', () => {
  it('renderiza por defecto el wordmark "TrainingView" como role="img"', () => {
    renderWithProviders(<BrandBadge />);
    const badge = screen.getByRole('img', { name: /trainingview/i });
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('TrainingView');
  });

  it('aplica tone neutral por defecto via data-tone', () => {
    renderWithProviders(<BrandBadge />);
    expect(screen.getByRole('img')).toHaveAttribute('data-tone', 'neutral');
  });

  it('soporta variante tone="warning" (OAuth conflict)', () => {
    renderWithProviders(<BrandBadge tone="warning" />);
    expect(screen.getByRole('img')).toHaveAttribute('data-tone', 'warning');
  });

  it('soporta variante tone="surface"', () => {
    renderWithProviders(<BrandBadge tone="surface" />);
    expect(screen.getByRole('img')).toHaveAttribute('data-tone', 'surface');
  });

  it('permite override del wordmark y usa el nuevo valor como aria-label por defecto', () => {
    renderWithProviders(<BrandBadge wordmark="TV" />);
    const badge = screen.getByRole('img', { name: 'TV' });
    expect(badge).toHaveTextContent('TV');
  });

  it('respeta aria-label personalizado sobre el wordmark', () => {
    renderWithProviders(<BrandBadge wordmark="TV" aria-label="Logo de TrainingView" />);
    expect(screen.getByRole('img', { name: 'Logo de TrainingView' })).toBeInTheDocument();
  });

  it('permite extender className sin perder estilos base de tamaño', () => {
    renderWithProviders(<BrandBadge className="custom-extra" />);
    const badge = screen.getByRole('img');
    expect(badge).toHaveClass('custom-extra');
    // h-24 = 96px (token tailwind), garantiza la spec 96x96.
    expect(badge).toHaveClass('h-24');
    expect(badge).toHaveClass('w-24');
  });

  it('usa rounded-full (radius badge v2 = 48px = mitad de 96)', () => {
    renderWithProviders(<BrandBadge />);
    expect(screen.getByRole('img')).toHaveClass('rounded-full');
  });
});
