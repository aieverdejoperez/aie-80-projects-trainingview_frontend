// Text — covers render, variants (size/weight/tone/family/align/truncate),
// polymorfismo vía `as`, Heading wrapper, accesibilidad y forwardRef.

import { createRef } from 'react';
import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Heading, Text } from './text';

describe('Text', () => {
  it('renderiza como <p> por defecto con los children', () => {
    renderWithProviders(<Text>Hola mundo</Text>);
    const node = screen.getByText('Hola mundo');
    expect(node).toBeInTheDocument();
    expect(node.tagName).toBe('P');
  });

  it('aplica las clases de defaultVariants (size base, weight regular, family body)', () => {
    renderWithProviders(<Text data-testid="t">contenido</Text>);
    const el = screen.getByTestId('t');
    expect(el.className).toContain('text-base');
    expect(el.className).toContain('leading-6');
    expect(el.className).toContain('font-normal');
    expect(el.className).toContain('font-[family-name:var(--font-body)]');
    expect(el.className).toContain('text-left');
  });

  it('soporta polimorfismo via prop `as` para renderizar otro elemento', () => {
    renderWithProviders(
      <Text as="span" data-testid="span-text">
        Inline
      </Text>,
    );
    const el = screen.getByTestId('span-text');
    expect(el.tagName).toBe('SPAN');
    expect(el).toHaveTextContent('Inline');
  });

  it('renderiza como heading semántico (h1) cuando as="h1" expone role heading', () => {
    renderWithProviders(<Text as="h1">Titular</Text>);
    expect(screen.getByRole('heading', { level: 1, name: 'Titular' })).toBeInTheDocument();
  });

  it('aplica la variante size (display 4xl)', () => {
    renderWithProviders(
      <Text size="4xl" data-testid="display">
        display
      </Text>,
    );
    const el = screen.getByTestId('display');
    expect(el.className).toContain('text-4xl');
    expect(el.className).toContain('leading-10');
  });

  it('aplica la variante size para caption (xs)', () => {
    renderWithProviders(
      <Text size="xs" data-testid="caption">
        caption
      </Text>,
    );
    const el = screen.getByTestId('caption');
    expect(el.className).toContain('text-xs');
    expect(el.className).toContain('leading-4');
  });

  it('aplica las variantes weight, tone y family combinadas', () => {
    renderWithProviders(
      <Text data-testid="combo" weight="bold" tone="danger" family="display">
        combo
      </Text>,
    );
    const el = screen.getByTestId('combo');
    expect(el.className).toContain('font-bold');
    expect(el.className).toContain('text-[var(--color-danger)]');
    expect(el.className).toContain('font-[family-name:var(--font-display)]');
  });

  it('aplica align y truncate cuando se piden', () => {
    renderWithProviders(
      <Text data-testid="trunc" align="center" truncate>
        texto muy largo
      </Text>,
    );
    const el = screen.getByTestId('trunc');
    expect(el.className).toContain('text-center');
    expect(el.className).toContain('truncate');
  });

  it('mergea className personalizada con las clases de variantes', () => {
    renderWithProviders(
      <Text data-testid="custom" className="custom-cls">
        custom
      </Text>,
    );
    const el = screen.getByTestId('custom');
    expect(el.className).toContain('custom-cls');
    expect(el.className).toContain('text-base');
  });

  it('propaga atributos HTML (aria-label, id) al elemento subyacente', () => {
    renderWithProviders(
      <Text id="t-id" aria-label="descripcion accesible">
        contenido
      </Text>,
    );
    const el = screen.getByLabelText('descripcion accesible');
    expect(el).toHaveAttribute('id', 't-id');
  });

  it('forwardRef expone el nodo DOM', () => {
    const ref = createRef<HTMLElement>();
    renderWithProviders(
      <Text ref={ref} as="span">
        ref test
      </Text>,
    );
    expect(ref.current).toBeInstanceOf(HTMLElement);
    expect(ref.current?.tagName).toBe('SPAN');
  });
});

describe('Heading', () => {
  it('renderiza h1 por defecto con familia display y peso bold', () => {
    renderWithProviders(<Heading>Bienvenida</Heading>);
    const el = screen.getByRole('heading', { level: 1, name: 'Bienvenida' });
    expect(el.tagName).toBe('H1');
    expect(el.className).toContain('font-bold');
    expect(el.className).toContain('font-[family-name:var(--font-display)]');
    expect(el.className).toContain('text-[var(--color-text-strong)]');
    // h1 → size 4xl
    expect(el.className).toContain('text-4xl');
  });

  it('mapea el level al tamaño correspondiente (h3 -> 2xl)', () => {
    renderWithProviders(<Heading level={3}>Sección</Heading>);
    const el = screen.getByRole('heading', { level: 3, name: 'Sección' });
    expect(el.tagName).toBe('H3');
    expect(el.className).toContain('text-2xl');
  });

  it('permite override del size pasado por props', () => {
    renderWithProviders(
      <Heading level={2} size="sm">
        Pequeño
      </Heading>,
    );
    const el = screen.getByRole('heading', { level: 2, name: 'Pequeño' });
    expect(el.className).toContain('text-sm');
    expect(el.className).not.toContain('text-3xl');
  });
});
