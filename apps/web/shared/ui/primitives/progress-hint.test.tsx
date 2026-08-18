// ProgressHint — render default + variant compact + clamp + label customizable.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { ProgressHint } from './progress-hint';

describe('ProgressHint', () => {
  it('renderiza label canonico "Paso X de Y" y la barra con valores ARIA correctos', () => {
    renderWithProviders(<ProgressHint current={2} total={4} />);

    expect(screen.getByText('Paso 2 de 4')).toBeInTheDocument();
    expect(screen.getByText('2/4')).toBeInTheDocument();

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '2');
    expect(bar).toHaveAttribute('aria-valuemax', '4');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
  });

  it('permite sobrescribir el label visible', () => {
    renderWithProviders(<ProgressHint current={1} total={3} label="Verificando email" />);

    expect(screen.getByText('Verificando email')).toBeInTheDocument();
    expect(screen.queryByText('Paso 1 de 3')).not.toBeInTheDocument();
  });

  it('en variant compact oculta el texto y mantiene la barra accesible', () => {
    renderWithProviders(
      <ProgressHint current={3} total={5} variant="compact" aria-label="Onboarding" />,
    );

    expect(screen.queryByText('Paso 3 de 5')).not.toBeInTheDocument();
    expect(screen.queryByText('3/5')).not.toBeInTheDocument();

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '3');
    expect(bar).toHaveAttribute('aria-label', 'Onboarding');
  });

  it('clampa current al rango [0, total] ante valores fuera de rango', () => {
    renderWithProviders(<ProgressHint current={99} total={4} />);

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuenow', '4');
    expect(screen.getByText('Paso 4 de 4')).toBeInTheDocument();
  });

  it('aplica el porcentaje correcto al fill (50% en 2 de 4)', () => {
    const { container } = renderWithProviders(<ProgressHint current={2} total={4} />);
    const fill = container.querySelector('[role="progressbar"] > div') as HTMLElement | null;
    expect(fill).not.toBeNull();
    expect(fill?.style.width).toBe('50%');
  });
});
