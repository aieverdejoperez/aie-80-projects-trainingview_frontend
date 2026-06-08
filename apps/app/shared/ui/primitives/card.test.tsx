// Card — cubre subcomponentes, padding variants y comportamiento de borde.

import { describe, expect, it } from 'vitest';

import { renderWithProviders, screen } from '@/tests/shared/render';

import { Card, CardBody, CardDescription, CardFooter, CardHeader, CardTitle } from './card';

describe('Card', () => {
  it('renderiza subcomponentes en orden', () => {
    renderWithProviders(
      <Card data-testid="card">
        <CardHeader>
          <CardTitle>Title</CardTitle>
          <CardDescription>Sub</CardDescription>
        </CardHeader>
        <CardBody>Body</CardBody>
        <CardFooter>Footer</CardFooter>
      </Card>,
    );
    expect(screen.getByTestId('card')).toBeInTheDocument();
    expect(screen.getByText('Title').tagName).toBe('H3');
    expect(screen.getByText('Sub')).toBeInTheDocument();
    expect(screen.getByText('Body')).toBeInTheDocument();
    expect(screen.getByText('Footer')).toBeInTheDocument();
  });

  it('aplica padding por defecto (md → p-4)', () => {
    renderWithProviders(<Card data-testid="card">body</Card>);
    expect(screen.getByTestId('card').className).toContain('p-4');
  });

  describe('padding variants', () => {
    it.each([
      ['none', null],
      ['sm', 'p-3'],
      ['md', 'p-4'],
      ['lg', 'p-6'],
      ['xl', 'p-8'],
    ] as const)('padding="%s" aplica la clase esperada', (padding, expected) => {
      renderWithProviders(
        <Card data-testid="card" padding={padding}>
          body
        </Card>,
      );
      const el = screen.getByTestId('card');
      if (expected) {
        expect(el.className).toContain(expected);
      } else {
        // padding="none" no debe inyectar ninguna clase p-*
        expect(el.className).not.toMatch(/\sp-\d/);
      }
    });
  });

  it('aplica elevation (plano v2) y radius simultáneamente con padding', () => {
    renderWithProviders(
      <Card data-testid="x" elevation="lg" padding="xl" radius="xl">
        body
      </Card>,
    );
    const el = screen.getByTestId('x');
    // v2 es plano: la variante elevation existe en la API pero no inyecta sombra.
    expect(el.className).toContain('shadow-none');
    expect(el.className).toContain('p-8');
    expect(el.className).toContain('rounded-xl');
  });

  describe('borde', () => {
    it('incluye border por defecto', () => {
      renderWithProviders(<Card data-testid="card">contenido</Card>);
      const el = screen.getByTestId('card');
      expect(el.className).toContain('border');
      expect(el.className).toContain('var(--color-border-soft)');
    });

    it('permite anular el borde mediante className (border-0)', () => {
      renderWithProviders(
        <Card data-testid="card" className="border-0">
          contenido
        </Card>,
      );
      const el = screen.getByTestId('card');
      // El override por className llega después y queda en el className final.
      expect(el.className).toContain('border-0');
    });
  });

  it('expone focus ring cuando es interactive', () => {
    renderWithProviders(
      <Card data-testid="y" interactive tabIndex={0}>
        click
      </Card>,
    );
    const el = screen.getByTestId('y');
    expect(el.className).toContain('focus-visible:outline-2');
    expect(el.className).toContain('cursor-pointer');
  });

  it('reenvía props HTML al div raíz (role, aria-label, onClick)', () => {
    const handleClick = (() => {
      let called = false;
      const fn = () => {
        called = true;
      };
      (fn as unknown as { wasCalled: () => boolean }).wasCalled = () => called;
      return fn as typeof fn & { wasCalled: () => boolean };
    })();

    renderWithProviders(
      // biome-ignore lint/a11y/useSemanticElements: el test verifica precisamente el comportamiento role="button" sobre Card
      <Card aria-label="Tarjeta de plan" data-testid="card" onClick={handleClick} role="button">
        contenido
      </Card>,
    );

    const card = screen.getByRole('button', { name: 'Tarjeta de plan' });
    expect(card).toBe(screen.getByTestId('card'));
    card.click();
    expect(handleClick.wasCalled()).toBe(true);
  });

  it('soporta ref forwarding al elemento DOM', () => {
    let captured: HTMLDivElement | null = null;
    renderWithProviders(
      <Card
        data-testid="card"
        ref={(node) => {
          captured = node;
        }}
      >
        contenido
      </Card>,
    );
    expect(captured).not.toBeNull();
    expect(captured).toBe(screen.getByTestId('card'));
  });
});
