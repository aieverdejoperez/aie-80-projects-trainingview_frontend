// Un pictograma de deporte que no pinta nada NO falla: sale una baldosa de color vacía.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTA PRUEBA HACE RUIDOSO
//
// El selector de deporte del modal de nueva sesión salía **sin ningún icono**. La causa era
// una sola palabra: pasaba `glyph={...}` y el componente lee `name`. Con `name` a `undefined`,
// `SportGlyph` resuelve `paths = []` y devuelve un `<svg>` sin un solo trazo — y de paso
// `glyph` se colaba al DOM como atributo inválido.
//
// Lo peor es cuánto duró y por qué. `tsc` lo llevaba gritando (`TS2322: Property 'glyph' does
// not exist`) y se venía despachando como «rojo de base, no es mío» — incluido por mí, varias
// veces el mismo día. Un error de tipos heredado que nadie investiga acaba siendo un fallo
// visible en pantalla. Al arreglarlo apareció la segunda mitad: `"generic"` tampoco existe en
// el set, así que el respaldo de los tipos no deportivos también pintaba vacío.
//
// Lo que se protege aquí NO es «se le pasa la prop `name`» —eso pasaría igual con un nombre
// que no existe— sino que **el SVG salga con trazos dentro**.

import { SportGlyph } from '@/shared/ui/primitives/sport-glyph';
import { renderWithProviders } from '@/tests/shared/render';
import { describe, expect, it } from 'vitest';

/** Cuenta los `<path>` que de verdad se han pintado. */
function trazosDe(contenedor: HTMLElement): number {
  return contenedor.querySelectorAll('svg[data-sport-glyph] path').length;
}

describe('SportGlyph pinta trazos de verdad', () => {
  it('un deporte del set sale con dibujo', () => {
    const { container } = renderWithProviders(<SportGlyph name="cycling" />);
    expect(trazosDe(container)).toBeGreaterThan(0);
  });

  it('los deportes que usa el selector salen todos con dibujo', () => {
    for (const nombre of ['running', 'cycling', 'swimming', 'strength', 'trail'] as const) {
      const { container } = renderWithProviders(<SportGlyph name={nombre} />);
      expect(trazosDe(container), nombre).toBeGreaterThan(0);
    }
  });

  // CONTROL DEL INSTRUMENTO. Sin esto, un `trazosDe` que devolviera siempre un número
  // positivo haría pasar todo lo de arriba. Se exige que DISTINGA el caso vacío.
  it('sin nombre no pinta nada, y el contador lo nota (control)', () => {
    const { container } = renderWithProviders(<SportGlyph />);
    expect(trazosDe(container)).toBe(0);
  });

  it('un nombre que no existe en el set tampoco pinta (control)', () => {
    // Es exactamente lo que pasaba con `"generic"`: se pasaba como si fuera un pictograma
    // y no lo es. El primitivo no revienta —está bien— pero no dibuja, así que el llamante
    // NO puede usarlo como respaldo.
    const { container } = renderWithProviders(<SportGlyph name={'generic' as never} />);
    expect(trazosDe(container)).toBe(0);
  });
});
