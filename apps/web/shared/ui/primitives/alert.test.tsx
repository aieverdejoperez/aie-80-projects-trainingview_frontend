// Alert — cubre render por tono (info/success/warn/danger), title + description e icono.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Alert, type AlertTone } from './alert';

describe('Alert', () => {
  it('renderiza descripción por defecto con tono info y rol alert', () => {
    renderWithProviders(<Alert>Mensaje informativo</Alert>);

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(alert).toHaveTextContent('Mensaje informativo');
  });

  it('renderiza el title cuando se proporciona junto a la descripción', () => {
    renderWithProviders(
      <Alert tone="info" title="Atención">
        Descripción del aviso
      </Alert>,
    );

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Atención');
    expect(alert).toHaveTextContent('Descripción del aviso');

    const titulo = screen.getByText('Atención');
    expect(titulo.tagName).toBe('SPAN');
    expect(titulo.className).toContain('font-semibold');
  });

  it('omite el title cuando no se pasa', () => {
    renderWithProviders(<Alert tone="info">Solo descripción</Alert>);

    expect(screen.queryByText('Atención')).not.toBeInTheDocument();
    expect(screen.getByText('Solo descripción')).toBeInTheDocument();
  });

  it.each<AlertTone>(['info', 'success', 'warn', 'danger'])(
    'aplica los tokens de color v2 (fondo + texto + borde) para el tono %s',
    (tono) => {
      // v2: el color del tono se aplica vía clases con tokens var(--*)
      // (fondo + texto + borde), no inline styles. Verificamos las clases clave.
      const claseEsperadaPorTono: Record<AlertTone, { bg: string; text: string; border: string }> =
        {
          danger: {
            bg: 'bg-[var(--color-danger-soft)]',
            text: 'text-[var(--color-danger-strong)]',
            border: 'border-[var(--color-danger)]',
          },
          warn: {
            bg: 'bg-[var(--color-warning-soft)]',
            text: 'text-[var(--color-text-strong)]',
            border: 'border-[var(--color-border-checkbox)]',
          },
          success: {
            bg: 'bg-[var(--color-surface-muted)]',
            text: 'text-[var(--color-text-strong)]',
            border: 'border-[var(--color-primary)]',
          },
          info: {
            bg: 'bg-[var(--color-surface-muted)]',
            text: 'text-[var(--color-text-strong)]',
            border: 'border-[var(--color-border-soft)]',
          },
        };

      renderWithProviders(
        <Alert tone={tono} title={`Título ${tono}`}>
          Contenido {tono}
        </Alert>,
      );

      const alert = screen.getByRole('alert');
      const esperado = claseEsperadaPorTono[tono];

      expect(alert.className).toContain(esperado.bg);
      expect(alert.className).toContain(esperado.text);
      expect(alert.className).toContain(esperado.border);
    },
  );

  it('renderiza un icono SVG (lucide) dentro del alert', () => {
    const { container } = renderWithProviders(<Alert tone="success">Operación correcta</Alert>);

    const icono = container.querySelector('svg');
    expect(icono).not.toBeNull();
    expect(icono).toHaveAttribute('width', '18');
    expect(icono).toHaveAttribute('height', '18');
  });

  it('cambia el icono según el tono', () => {
    const { container: cInfo, unmount } = renderWithProviders(<Alert tone="info">x</Alert>);
    const svgInfo = cInfo.querySelector('svg')?.outerHTML ?? '';
    unmount();

    const { container: cDanger } = renderWithProviders(<Alert tone="danger">x</Alert>);
    const svgDanger = cDanger.querySelector('svg')?.outerHTML ?? '';

    expect(svgInfo).not.toEqual('');
    expect(svgDanger).not.toEqual('');
    expect(svgInfo).not.toEqual(svgDanger);
  });

  it('concatena className adicional sin perder las clases base', () => {
    renderWithProviders(
      <Alert tone="warn" className="mt-4 custom-extra">
        Aviso
      </Alert>,
    );

    const alert = screen.getByRole('alert');
    expect(alert.className).toContain('custom-extra');
    expect(alert.className).toContain('mt-4');
    // Clase base esperada del componente:
    expect(alert.className).toContain('flex');
  });

  it('acepta children complejos (ReactNode), no solo string', () => {
    renderWithProviders(
      <Alert tone="success" title="Hecho">
        <strong data-testid="bold-inner">Guardado</strong> con éxito
      </Alert>,
    );

    expect(screen.getByTestId('bold-inner')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Guardado con éxito');
  });
});
