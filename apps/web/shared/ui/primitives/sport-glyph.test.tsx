// SportGlyph — cubre render de todos los glyphs, tokenización (currentColor, sin hex),
// tamaño configurable y geometría fiel al set Figma (viewBox 28×28).

import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/tests/shared/render';

import { SPORT_GLYPH_NAMES, SportGlyph } from './sport-glyph';

describe('SportGlyph', () => {
  it('expone los 31 deportes del set Figma, incluidos los 8 del landing', () => {
    // 29 + triathlon y climbing, añadidos con el rediseño del calendario (91fdba87).
    // El número existe para que el set no crezca por accidente: si sube, hay que venir
    // aquí a decir qué se ha añadido y por qué.
    expect(SPORT_GLYPH_NAMES).toHaveLength(31);
    for (const sport of [
      'running',
      'cycling',
      'swimming',
      'strength',
      'trail',
      'yoga',
      'crossfit',
      'ski',
      // Triatlón es uno de los OCHO deportes que sirve hoy el catálogo real, así que su
      // pictograma no es decorativo: sin él, `sportGlyphForCode('triatlon')` no resuelve
      // y un deporte real se queda sin identidad (lo fija `sport-presentation.test.ts`).
      'triathlon',
      'climbing',
    ] as const) {
      expect(SPORT_GLYPH_NAMES).toContain(sport);
    }
  });

  it('renderiza cada glyph como SVG con paths y sin crashear', () => {
    for (const name of SPORT_GLYPH_NAMES) {
      const { container, unmount } = renderWithProviders(<SportGlyph name={name} />);
      const svg = container.querySelector('svg');
      expect(svg, `glyph ${name} debe renderizar un <svg>`).not.toBeNull();
      expect(svg?.getAttribute('viewBox')).toBe('0 0 28 28');
      expect(svg?.querySelectorAll('path').length).toBeGreaterThan(0);
      unmount();
    }
  });

  it('tokeniza el color vía currentColor (nunca hex hardcoded)', () => {
    const { container } = renderWithProviders(<SportGlyph name="ski" />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('stroke')).toBe('currentColor');
    expect(container.innerHTML).not.toMatch(/#[0-9a-fA-F]{6}/);
  });

  it('respeta el tamaño configurable (default 28)', () => {
    const { container } = renderWithProviders(<SportGlyph name="running" size={40} />);
    const svg = container.querySelector('svg');
    expect(svg?.getAttribute('width')).toBe('40');
    expect(svg?.getAttribute('height')).toBe('40');
  });

  it('es decorativo por defecto (aria-hidden)', () => {
    const { container } = renderWithProviders(<SportGlyph name="trail" />);
    expect(container.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  // Defensa del primitivo: un deporte del catálogo SIN pictograma en el set NO debe
  // crashear el render con `undefined.map` — renderiza un SVG vacío. Esta garantía es la
  // que permite que la presentación de un deporte desconocido sea NEUTRA en vez de caer
  // al glyph de otro deporte.
  //
  // El ejemplo era `triathlon`, que desde el rediseño del calendario YA existe en el set:
  // con él el test dejaba de probar nada (renderizaba 3 paths, o sea el pictograma de un
  // deporte real). Se usa un nombre que no está ni estará en el set.
  it('no crashea con un name fuera del set (renderiza SVG sin paths)', () => {
    let container!: HTMLElement;
    expect(() => {
      ({ container } = renderWithProviders(<SportGlyph name={'quidditch' as never} />));
    }).not.toThrow();
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg?.querySelectorAll('path').length).toBe(0);
  });
});
