// SportGlyph — cubre render de todos los glyphs, tokenización (currentColor, sin hex),
// tamaño configurable y geometría fiel al set Figma (viewBox 28×28).

import { describe, expect, it } from 'vitest';

import { renderWithProviders } from '@/tests/shared/render';

import { SPORT_GLYPH_NAMES, SportGlyph } from './sport-glyph';

describe('SportGlyph', () => {
  it('expone los 29 deportes del set Figma, incluidos los 8 del landing', () => {
    expect(SPORT_GLYPH_NAMES).toHaveLength(29);
    for (const sport of [
      'running',
      'cycling',
      'swimming',
      'strength',
      'trail',
      'yoga',
      'crossfit',
      'ski',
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
});
