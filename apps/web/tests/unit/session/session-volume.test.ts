// `parseMeters`/`computeTotalMeters` solo entendían metros: daban 0 en cualquier sesión
// que no fuera natación (running en km, fuerza en reps, movilidad en minutos). Estos
// tests fijan la generalización por familia de unidad y, sobre todo, que los wrappers de
// compatibilidad (`parseMeters`, `computeTotalMeters`, `formatMeters`) siguen dando
// EXACTAMENTE lo mismo que antes para natación — si alguno cambiara, algo se ha roto.

import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import {
  computeTotalAmount,
  computeTotalMeters,
  formatAmount,
  formatMeters,
  parseMeters,
  parseVolumeAmount,
  unitFamilyOf,
} from '@/lib/data/session-volume';
import { describe, expect, it } from 'vitest';

describe('unitFamilyOf', () => {
  it('reparte los 8 deportes con estructura entre distance/time/reps', () => {
    expect(unitFamilyOf('swimming')).toBe('distance');
    expect(unitFamilyOf('running')).toBe('distance');
    expect(unitFamilyOf('trail')).toBe('distance');
    expect(unitFamilyOf('cycling')).toBe('distance');
    expect(unitFamilyOf('cycling-road')).toBe('distance');
    expect(unitFamilyOf('brick')).toBe('distance');
    expect(unitFamilyOf('strength')).toBe('reps');
    expect(unitFamilyOf('mobility')).toBe('time');
  });
});

describe('parseVolumeAmount', () => {
  // Control: la MISMA cadena da un número distinto según la familia — si no, la familia
  // no está haciendo nada y el parseo sería el genérico de siempre disfrazado.
  it('la familia cambia lo que se lee de la misma cadena de dígitos', () => {
    expect(parseVolumeAmount('45', 'reps')).toBe(45);
    expect(parseVolumeAmount('45', 'distance')).toBe(0); // "45" sin unidad no es distancia válida
  });

  it('distancia: metros y kilómetros', () => {
    expect(parseVolumeAmount('100m', 'distance')).toBe(100);
    expect(parseVolumeAmount('2.5km', 'distance')).toBe(2500);
    expect(parseVolumeAmount('10km', 'distance')).toBe(10000);
  });

  it('tiempo: minutos y segundos, sin confundir "30\'\'" con minutos', () => {
    expect(parseVolumeAmount("45'", 'time')).toBe(45);
    expect(parseVolumeAmount("30''", 'time')).toBe(0.5);
    expect(parseVolumeAmount("90''", 'time')).toBe(1.5);
  });

  it('reps: la cifra inicial, con o sin sufijo', () => {
    expect(parseVolumeAmount('12reps', 'reps')).toBe(12);
    expect(parseVolumeAmount('12', 'reps')).toBe(12);
  });

  it('vacío o sin match → 0, nunca NaN', () => {
    expect(parseVolumeAmount(undefined, 'distance')).toBe(0);
    expect(parseVolumeAmount('suave', 'distance')).toBe(0);
    expect(Number.isNaN(parseVolumeAmount('suave', 'time'))).toBe(false);
  });
});

describe('computeTotalAmount', () => {
  it('fuerza: series × reps por serie, igual que natación multiplica series × metros', () => {
    const serie: V6ExerciseNode = {
      id: 'n1',
      level: 1,
      kind: 'exercise',
      multiplier: '4x',
      volume: '12reps',
    };
    expect(computeTotalAmount(serie, 'reps')).toBe(48);
  });

  it('movilidad: suma de bloques de tiempo sin multiplicador', () => {
    const rutina: V6ExerciseNode = {
      id: 'n1',
      level: 1,
      kind: 'exercise',
      children: [
        { id: 'n2', level: 2, kind: 'exercise', volume: "10'" },
        { id: 'n3', level: 2, kind: 'exercise', volume: "5'" },
      ],
    };
    expect(computeTotalAmount(rutina, 'time')).toBe(15);
  });
});

describe('compatibilidad: los wrappers de distancia no cambian de comportamiento', () => {
  it('parseMeters sigue leyendo solo metros, igual que antes de generalizar', () => {
    expect(parseMeters('100m')).toBe(100);
    expect(parseMeters("30''")).toBe(0);
    expect(parseMeters(undefined)).toBe(0);
  });

  it('computeTotalMeters reproduce el caso real de INITIAL_BLOCKS (12×100m con variación)', () => {
    const nodo: V6ExerciseNode = {
      id: 'm1-1',
      level: 1,
      kind: 'exercise',
      multiplier: '12x',
      volume: '100m',
      children: [
        {
          id: 'm1-1-var',
          level: 2,
          kind: 'info',
          prefix: 'Variación',
          children: [{ id: 'x', level: 3, kind: 'exercise', text: '1º-4º' }],
        },
      ],
    };
    expect(computeTotalMeters(nodo)).toBe(1200);
  });

  it('formatMeters sigue igual (km al pasar de 1000, sin decimales de más)', () => {
    expect(formatMeters(800)).toBe('800m');
    expect(formatMeters(1200)).toBe('1.2km');
    expect(formatMeters(2000)).toBe('2km');
  });
});

describe('formatAmount', () => {
  it('tiempo: minutos sueltos, horas cuando pasa de 60, segundos por debajo de 1', () => {
    expect(formatAmount(45, 'time')).toBe("45'");
    expect(formatAmount(90, 'time')).toBe('1h30');
    expect(formatAmount(120, 'time')).toBe('2h');
    expect(formatAmount(0.5, 'time')).toBe("30''");
  });

  it('reps: cifra + etiqueta', () => {
    expect(formatAmount(48, 'reps')).toBe('48 reps');
  });
});
