// Presentación de deportes — la regla es "NUNCA disfrazar un deporte de otro".
//
// Estos tests son la red que impide reintroducir el defecto que había en beta: los
// mapas de icono y color caían a `?? Waves` y `?? 'running'`, así que todo deporte
// fuera del mapa se pintaba como natación o se trataba como running. Como el catálogo
// real sirve los `code` derivados del nombre en español (`natacion`, `ciclismo`,
// `acuatlon`) y los mapas estaban escritos en inglés, NO casaba ni uno.

import { describe, expect, it } from 'vitest';

import sportsFx from './fixtures/sports.json';
import {
  NEUTRAL_SPORT_COLOR,
  isNeutralSportColor,
  normalizeSportCode,
  sportColor,
  sportColorFromHex,
  sportGlyphForCode,
} from './sport-presentation';
import { SportsResponseSchema } from './sports.contract';

describe('normalizeSportCode · misma regla que CatalogCode.Slugify del backend', () => {
  it('quita diacríticos y baja a minúsculas, como hace el backend con el nombre', () => {
    expect(normalizeSportCode('Natación')).toBe('natacion');
    expect(normalizeSportCode('Triatlón')).toBe('triatlon');
  });

  it('colapsa todo lo que no sea [a-z0-9] a un único guion y hace trim', () => {
    expect(normalizeSportCode('Ciclismo en Ruta')).toBe('ciclismo-en-ruta');
    expect(normalizeSportCode('  trail__running  ')).toBe('trail-running');
  });

  it('es idempotente sobre un code que ya viene slugificado del backend', () => {
    for (const code of ['natacion', 'ciclismo-en-ruta', 'swimming-open-water']) {
      expect(normalizeSportCode(code)).toBe(code);
    }
  });

  it('un code ausente o vacío no revienta: devuelve cadena vacía', () => {
    expect(normalizeSportCode(null)).toBe('');
    expect(normalizeSportCode(undefined)).toBe('');
    expect(normalizeSportCode('')).toBe('');
  });
});

describe('sportGlyphForCode · icono estático del FE, sin fallback mentiroso', () => {
  it('un code conocido en inglés (fixtures MSW) trae su pictograma', () => {
    expect(sportGlyphForCode('swimming')).toBe('swimming');
    expect(sportGlyphForCode('cycling')).toBe('cycling');
    expect(sportGlyphForCode('trail')).toBe('trail');
  });

  // Los OCHO codes que sirve hoy GET /api/v1/sports-catalog/sports. Este test es el
  // gate del mapa: si el catálogo gana un deporte y nadie añade su pictograma, aquí se
  // ve. Antes faltaban `gimnasio` y `trailrunning` —el mapa decía `fuerza` y `trail`,
  // que no son codes de DEPORTE— y esos dos salían sin icono en beta con su pictograma
  // ya dibujado y disponible.
  it('los 8 deportes del catálogo real traen su pictograma', () => {
    expect(sportGlyphForCode('natacion')).toBe('swimming');
    expect(sportGlyphForCode('ciclismo')).toBe('cycling');
    expect(sportGlyphForCode('ciclismo-indoor')).toBe('cycling');
    expect(sportGlyphForCode('gimnasio')).toBe('strength');
    expect(sportGlyphForCode('running')).toBe('running');
    expect(sportGlyphForCode('trailrunning')).toBe('trail');
    expect(sportGlyphForCode('triatlon')).toBe('triathlon');
    expect(sportGlyphForCode('piraguismo')).toBe('kayak');
    // El normalizador replica `CatalogCode.Slugify`, así que el nombre crudo también casa.
    expect(sportGlyphForCode('Natación')).toBe('swimming');
  });

  it('`fuerza` es una MODALIDAD, no un deporte: no tiene pictograma propio', () => {
    // Su deporte padre es `gimnasio`, y de ahí sale el icono. Mezclar codes de deporte
    // y de modalidad en el mismo mapa es lo que hacía que `gimnasio` no casara con nada.
    expect(sportGlyphForCode('fuerza')).toBeUndefined();
  });

  // ─── EL TEST QUE IMPORTA ───────────────────────────────────────────────────
  it('un code desconocido NO devuelve pictograma, y sobre todo NO el de natación', () => {
    for (const code of ['acuatlon', 'duatlon', 'senderismo', 'esto-no-existe', '']) {
      const glyph = sportGlyphForCode(code);
      expect(glyph).toBeUndefined();
      expect(glyph).not.toBe('swimming');
      expect(glyph).not.toBe('running');
    }
  });

  it('un code nulo o ausente tampoco cae a ningún deporte', () => {
    expect(sportGlyphForCode(null)).toBeUndefined();
    expect(sportGlyphForCode(undefined)).toBeUndefined();
  });
});

describe('sportColorFromHex · el color lo pone el catálogo, no el frontend', () => {
  it('un hex válido del catálogo se usa tal cual', () => {
    expect(sportColorFromHex('#1D62B8')).toBe('#1D62B8');
    expect(sportColorFromHex('#abc')).toBe('#abc');
    expect(sportColorFromHex('  #1d62b8  ')).toBe('#1d62b8');
  });

  it('colorHex null o ausente da color NEUTRO', () => {
    expect(sportColorFromHex(null)).toBe(NEUTRAL_SPORT_COLOR);
    expect(sportColorFromHex(undefined)).toBe(NEUTRAL_SPORT_COLOR);
    expect(sportColorFromHex('')).toBe(NEUTRAL_SPORT_COLOR);
  });

  it('una cadena que no es un hex da neutro: nada sin validar llega a un style inline', () => {
    for (const basura of ['rojo', 'red', '1D62B8', '#12345', 'url(evil)', 'var(--x); x:y']) {
      expect(sportColorFromHex(basura)).toBe(NEUTRAL_SPORT_COLOR);
    }
  });

  it('el color neutro es un token, nunca un hex (lo exige tokens:audit)', () => {
    expect(NEUTRAL_SPORT_COLOR.startsWith('var(--')).toBe(true);
    expect(isNeutralSportColor(NEUTRAL_SPORT_COLOR)).toBe(true);
    expect(isNeutralSportColor('#1D62B8')).toBe(false);
  });
});

describe('sportColor · sobre deportes del catálogo real', () => {
  const sports = SportsResponseSchema.parse(sportsFx);
  const bySport = (code: string) => sports.find((sport) => sport.code === code);

  it('un deporte con color del catálogo se pinta con ESE color', () => {
    const swimming = bySport('swimming');
    expect(sportColor(swimming)).toBe(swimming?.colorHex);
    expect(isNeutralSportColor(sportColor(swimming))).toBe(false);
  });

  it('un deporte del catálogo SIN color se pinta neutro', () => {
    expect(sportColor(bySport('canoe'))).toBe(NEUTRAL_SPORT_COLOR);
  });

  it('un deporte que no está en el catálogo se pinta neutro', () => {
    expect(sportColor(null)).toBe(NEUTRAL_SPORT_COLOR);
    expect(sportColor(undefined)).toBe(NEUTRAL_SPORT_COLOR);
  });

  it('ningún color de deporte sale ya de un mapa del FE: o es del catálogo o es neutro', () => {
    for (const sport of sports) {
      const color = sportColor(sport);
      expect(color === sport.colorHex || color === NEUTRAL_SPORT_COLOR).toBe(true);
    }
  });
});
