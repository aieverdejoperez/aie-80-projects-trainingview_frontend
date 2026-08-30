// El pictograma del deporte SE LEE sobre su baldosa, en los once deportes.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTA PRUEBA HACE RUIDOSO
//
// La baldosa sólida pintaba el icono con `--color-on-zone` (#1a1c1d, onyx). Sobre Crossfit
// (`#66360F`, marrón oscuro del backend) eso da **1,71:1**: el icono no se ve. Laurent lo
// cazó mirando la pantalla.
//
// Y no era descuido: un comentario del componente decía que antes iba en BLANCO y se perdía
// sobre los colores claros. Alguien arregló los claros y rompió los oscuros. Poner blanco a
// secas habría hecho lo mismo al revés — medido: rompe `triathlon` (2,43) y `kayak` (2,49).
//
// Por eso lo que se protege aquí NO es «la tinta es blanca» (eso pasaría igual con la
// baldosa rota), sino **el contraste real de la pareja, deporte a deporte**.

import { describe, expect, it } from 'vitest';

import { DEFAULT_SPORT_COLORS } from '@/shared/design/tokens';
import {
  CONTRASTE_MINIMO_GRAFICO,
  TINTA_DE_BALDOSA,
  baldosaDeDeporte,
  contraste,
  fondoDeBaldosa,
} from '@/shared/sports-catalog/baldosa-de-deporte';

/** El de Crossfit no está en el mapa por defecto: llega del backend. Es el caso de Laurent. */
const CROSSFIT = '#66360F';

describe('el medidor de contraste (control del instrumento)', () => {
  it('distingue lo legible de lo ilegible', () => {
    // Sin esto, un `contraste()` que devolviera siempre 21 dejaría pasar todo lo de abajo.
    expect(contraste('#ffffff', '#000000')).toBeCloseTo(21, 0);
    expect(contraste('#ffffff', '#ffffff')).toBeCloseTo(1, 1);
    // Los dos casos reales del fallo:
    expect(contraste('#1a1c1d', CROSSFIT)).toBeLessThan(2);
    expect(contraste('#ffffff', CROSSFIT)).toBeGreaterThan(9);
  });

  it('un hex que no lo es no revienta: devuelve 1 y el color se deja como está', () => {
    expect(contraste('no-soy-un-color', '#ffffff')).toBe(1);
    expect(fondoDeBaldosa('no-soy-un-color')).toBe('no-soy-un-color');
  });
});

describe('EL FALLO ERA REAL, y ninguna tinta fija lo arregla', () => {
  const TODOS = { ...DEFAULT_SPORT_COLORS, crossfit: CROSSFIT };

  it('con la tinta ONYX de antes, dos deportes suspenden', () => {
    const rotos = Object.entries(TODOS).filter(
      ([, hex]) => contraste('#1a1c1d', hex) < CONTRASTE_MINIMO_GRAFICO,
    );
    expect(rotos.map(([k]) => k).sort()).toEqual(['crossfit', 'strength']);
  });

  it('con BLANCO a secas sobre el color SIN corregir, otros dos suspenden', () => {
    // Éste es el caso que impide «cambiarlo a blanco y ya». Si alguien lo hace, esta
    // prueba dice exactamente cuáles se rompen.
    const rotos = Object.entries(TODOS).filter(
      ([, hex]) => contraste(TINTA_DE_BALDOSA, hex) < CONTRASTE_MINIMO_GRAFICO,
    );
    expect(rotos.map(([k]) => k).sort()).toEqual(['kayak', 'triathlon']);
  });
});

describe('la baldosa corregida: blanco SIEMPRE, y ninguno por debajo del umbral', () => {
  const TODOS = { ...DEFAULT_SPORT_COLORS, crossfit: CROSSFIT };

  for (const [deporte, hex] of Object.entries(TODOS)) {
    it(`«${deporte}» se lee`, () => {
      const { fondo, tinta } = baldosaDeDeporte(hex);
      expect(tinta).toBe('#ffffff');
      const razon = contraste(tinta, fondo);
      expect(
        razon,
        `${deporte}: blanco sobre ${fondo} da ${razon.toFixed(2)}:1 y hace falta ${CONTRASTE_MINIMO_GRAFICO}`,
      ).toBeGreaterThanOrEqual(CONTRASTE_MINIMO_GRAFICO);
    });
  }

  it('no oscurece lo que ya se lee (no repinta por gusto)', () => {
    // `strength` ya da 7,39 con blanco: tiene que salir INTACTO. Si la función oscureciera
    // siempre, todos los deportes perderían su color y esta prueba lo caza.
    const strength = DEFAULT_SPORT_COLORS.strength ?? '';
    expect(fondoDeBaldosa(strength).toLowerCase()).toBe(strength.toLowerCase());
  });

  it('SÍ oscurece los dos que lo necesitan, y sólo lo justo', () => {
    for (const clave of ['triathlon', 'kayak'] as const) {
      const original = DEFAULT_SPORT_COLORS[clave] ?? '';
      const corregido = fondoDeBaldosa(original);
      expect(corregido.toLowerCase(), clave).not.toBe(original.toLowerCase());
      // «Lo justo»: no se pasa de largo hasta casi negro. Un salto de más de 6:1
      // significaría que ha seguido oscureciendo después de llegar.
      expect(contraste(TINTA_DE_BALDOSA, corregido), clave).toBeLessThan(6);
    }
  });

  it('un color que ya es negro no entra en bucle', () => {
    // El tope de vueltas existe por esto. Sin él, un color imposible colgaría el render.
    expect(fondoDeBaldosa('#000000')).toBe('#000000');
  });
});
