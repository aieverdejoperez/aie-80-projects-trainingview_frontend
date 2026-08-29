// El programmingio pinta con el COLOR DEL CATÁLOGO. Estos tests fijan las tres respuestas
// posibles del join (color del deporte · neutro · nada mientras carga) y, sobre todo, la
// regla que las sostiene: una actividad NUNCA se pinta con el color de otro deporte.

import { NEUTRAL_SPORT_COLOR, type Sport, type SportDiscipline } from '@/shared/sports-catalog';
import { describe, expect, it } from 'vitest';
import { buildSportPresentationResolver } from './sport-presentation';

// Colores de laboratorio: son DATO del catálogo (lo que devolvería el backend), no
// decisiones de estilo del frontend. Distintos entre sí a propósito, para que un
// cruce de deportes salte a la vista en el assert.
const RUNNING_COLOR = '#FF7A00';
const GRAVEL_COLOR = '#7C3AED';

const running: Sport = {
  id: 'a1b2c3d4-0002-4e5f-8a6b-7c8d9e0f1a2b',
  code: 'running',
  name: 'Carrera',
  type: 'Deportiva',
  isActive: true,
  colorHex: RUNNING_COLOR,
};

const cycling: Sport = {
  id: 'a1b2c3d4-0004-4e5f-8a6b-7c8d9e0f1a2b',
  code: 'ciclismo',
  name: 'Ciclismo',
  type: 'Deportiva',
  isActive: true,
  colorHex: GRAVEL_COLOR,
};

/** Deporte real del catálogo de beta SIN color asignado todavía. */
const aquathlon: Sport = {
  id: 'a1b2c3d4-0009-4e5f-8a6b-7c8d9e0f1a2b',
  code: 'acuatlon',
  name: 'Acuatlón',
  type: 'Deportiva',
  isActive: true,
  colorHex: null,
};

const disciplines: SportDiscipline[] = [
  {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03',
    sportId: running.id,
    code: 'trail',
    name: 'Trail',
    isActive: true,
  },
  {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04',
    sportId: cycling.id,
    code: 'gravel',
    name: 'Gravel',
    isActive: true,
  },
  {
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05',
    sportId: aquathlon.id,
    code: 'acuatlon',
    name: 'Acuatlón',
    isActive: true,
  },
  {
    // Modalidad cuyo deporte padre NO está en el catálogo servido.
    id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c06',
    sportId: 'a1b2c3d4-9999-4e5f-8a6b-7c8d9e0f1a2b',
    code: 'hiit',
    name: 'HIIT',
    isActive: true,
  },
];

const UNKNOWN_DISCIPLINE_ID = '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4cff';

const resolve = buildSportPresentationResolver({
  sports: [running, cycling, aquathlon],
  disciplines,
  ready: true,
});

describe('resolución del color de una actividad del programmingio', () => {
  it('una actividad cuyo deporte tiene color se pinta con ESE color', () => {
    // "Gravel" es modalidad de Ciclismo: el color sale del deporte padre, no del token
    // `--color-sport-cycling` que decía otra cosa.
    expect(resolve('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04').sportColor).toBe(GRAVEL_COLOR);
    expect(resolve('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03').sportColor).toBe(RUNNING_COLOR);
  });

  it('una actividad cuyo deporte no tiene color se pinta con el NEUTRO', () => {
    const acuatlon = resolve('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05');
    expect(acuatlon.sportColor).toBe(NEUTRAL_SPORT_COLOR);
    // Y el neutro no es "algún gris cualquiera": es el token compartido, el mismo que
    // usa el resto de la app.
    expect(acuatlon.sportColor).not.toBe(RUNNING_COLOR);
    expect(acuatlon.sportColor).not.toBe(GRAVEL_COLOR);
  });

  it('⭐ una modalidad que no resuelve va NEUTRA, jamás con el color de otro deporte', () => {
    for (const id of [UNKNOWN_DISCIPLINE_ID, '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c06', null]) {
      const presentation = resolve(id);
      expect(presentation.sportColor).toBe(NEUTRAL_SPORT_COLOR);
      expect(presentation.sport).toBeNull();
      expect([RUNNING_COLOR, GRAVEL_COLOR]).not.toContain(presentation.sportColor);
    }
  });

  it('el pictograma sale del `code` del DEPORTE PADRE, no de la modalidad', () => {
    // La modalidad se llama "trail"; el deporte padre es "running" → glyph de running.
    // Si el glyph saliera de la modalidad, aquí habría 'trail'.
    expect(resolve('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03').sport).toBe('running');
    expect(resolve('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04').sport).toBe('cycling');
    // Deporte real sin pictograma en el set de Figma: sin glyph, no uno aproximado.
    expect(resolve('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05').sport).toBeNull();
  });

  it('la comparación de GUID no depende del caso (el catálogo de beta se cargó por CSV)', () => {
    expect(resolve('5B0D1A2E-3C4F-4A5B-8C6D-0E1F2A3B4C04').sportColor).toBe(GRAVEL_COLOR);
  });

  it('mientras el catálogo está en vuelo NO hay color (ni neutro): nada que repintar', () => {
    const pending = buildSportPresentationResolver({
      sports: [running, cycling, aquathlon],
      disciplines,
      ready: false,
    });
    // Devolver el neutro aquí pintaría todo el programmingio de un color que cambia un
    // instante después: un parpadeo en toda la pantalla.
    expect(pending('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04').sportColor).toBeNull();
    expect(pending('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04').sport).toBeNull();
  });

  it('resuelve correctamente por ID directo del deporte padre', () => {
    expect(resolve(running.id).sportColor).toBe(RUNNING_COLOR);
    expect(resolve(cycling.id).sportColor).toBe(GRAVEL_COLOR);
  });

  it('resuelve correctamente por código/slug de deporte o disciplina', () => {
    expect(resolve('running').sportColor).toBe(RUNNING_COLOR);
    expect(resolve('ciclismo').sportColor).toBe(GRAVEL_COLOR);
    expect(resolve('trail').sportColor).toBe(RUNNING_COLOR);
    expect(resolve('gravel').sportColor).toBe(GRAVEL_COLOR);
  });

  it('un catálogo caído (sin datos, ya no pendiente) resuelve a neutro, no se queda esperando', () => {
    const failed = buildSportPresentationResolver({
      sports: [],
      disciplines: [],
      ready: true,
    });
    expect(failed('5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04').sportColor).toBe(NEUTRAL_SPORT_COLOR);
  });
});
