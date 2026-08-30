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

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_SPORT_COLORS } from '@/shared/design/tokens';

import {
  BALDOSA_SIN_COLOR,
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

  // ESTA PRUEBA DECÍA LO CONTRARIO DE LO QUE DEBÍA, y la escribí yo.
  //
  // Afirmaba que «el color se deja como está» cuando no es un hex, como si fuese lo correcto.
  // No lo es: si no se puede medir el contraste, no se puede prometer que el blanco se lea
  // encima — y encima se pinta un pictograma blanco. Estaba consagrando el agujero en vez de
  // señalarlo, que es peor que no tener prueba: quien la leyera creería que está cubierto.
  //
  // Y el agujero no era teórico. `colorHex` es nullable en el contrato, y el llamante metía
  // `var(--color-text-faint)` cuando faltaba. Peor todavía: `NEUTRAL_SPORT_COLOR` vale
  // `var(--color-text-strong)`, que se vuelve BLANCO en los cuatro temas oscuros — o sea que
  // un deporte sin color acababa con icono blanco sobre baldosa blanca.
  it('un color que no se puede medir cae al neutro invariante, no se deja pasar', () => {
    expect(fondoDeBaldosa('no-soy-un-color')).toBe(BALDOSA_SIN_COLOR);
    expect(fondoDeBaldosa('')).toBe(BALDOSA_SIN_COLOR);
    // El caso REAL que lo destapó: una variable de CSS en vez de un hex.
    expect(fondoDeBaldosa('var(--color-text-faint)')).toBe(BALDOSA_SIN_COLOR);
    // Y el neutro es un TOKEN, no un color del tema: si fuera `--color-text-strong` sería
    // blanco en los temas oscuros y el icono blanco desaparecería.
    expect(BALDOSA_SIN_COLOR).not.toContain('text-strong');
  });

  it('el neutro está medido: el blanco se lee encima (5,20:1)', () => {
    // Se lee el valor del token de `theme.css` en vez de copiarlo: una cifra copiada a un
    // segundo sitio miente en cuanto se mueve.
    const theme = readFileSync(join(process.cwd(), 'app', 'theme.css'), 'utf8');
    const marca = '--color-baldosa-neutra:';
    const desde = theme.indexOf(marca);
    const hex = theme.slice(desde + marca.length, theme.indexOf(';', desde)).trim();
    expect(hex, '--color-baldosa-neutra ya no está en theme.css como hex').toMatch(
      /^#[0-9a-f]{6}$/i,
    );
    expect(contraste(TINTA_DE_BALDOSA, hex)).toBeGreaterThanOrEqual(CONTRASTE_MINIMO_GRAFICO);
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
