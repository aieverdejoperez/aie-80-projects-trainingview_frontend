// El orden canónico sale de `ejemplos.txt` (20 sesiones reales). Este test lo clava:
// si alguien reordena la tira o vuelve a meter FC/RPE/%Load en la prescripción, salta.

import {
  EXECUTION_ONLY_METRICS,
  SESSION_FIELD_ORDER,
  orderSessionFields,
  orderSessionTotals,
} from '@/shared/session-format';
import { describe, expect, it } from 'vitest';

describe('orden canónico de los campos de una serie', () => {
  it('es el de la fuente: volumen → detalle → intención → zona → descanso → material → ritmo', () => {
    expect([...SESSION_FIELD_ORDER]).toEqual([
      'volume',
      'detail',
      'intent',
      'zone',
      'rest',
      'gear',
      'pace',
    ]);
  });

  // `6x50m | Tec | Z1A | d./20" | Aletas |`
  it('respeta el orden aunque los campos lleguen desordenados', () => {
    const out = orderSessionFields({
      gear: 'Aletas',
      zone: 'Z1',
      volume: '6×50 m',
      rest: 'd./20"',
      detail: 'Tec',
    });
    expect(out.map((f) => f.field)).toEqual(['volume', 'detail', 'zone', 'rest', 'gear']);
  });

  // `8x100m | Z1A | d./20" |` — sin detalle, sin material: no se pinta hueco.
  it('un campo ausente no deja hueco ni desplaza a los siguientes', () => {
    const out = orderSessionFields({
      volume: '8×100 m',
      zone: 'Z1',
      rest: 'd./20"',
    });
    expect(out.map((f) => f.field)).toEqual(['volume', 'zone', 'rest']);
  });

  it('descarta los rellenos que se colaron en su día', () => {
    const out = orderSessionFields({
      volume: '400 m',
      detail: '—',
      zone: '',
      gear: '  ',
    });
    expect(out.map((f) => f.field)).toEqual(['volume']);
  });

  it('FC, RPE, %Load y potencia no son campos de prescripción', () => {
    for (const metric of EXECUTION_ONLY_METRICS) {
      expect(SESSION_FIELD_ORDER).not.toContain(metric);
    }
  });
});

describe('orden de los totales del pie de sesión', () => {
  // `**1.200 m · 42 min de trabajo · 10 min de seco · 7 min 20 s de pausa conocida.**`
  it('es distancia → trabajo → seco → pausa', () => {
    const out = orderSessionTotals({
      rest: '7 min 20 s',
      distance: '1.200 m',
      dryland: '10 min',
      workTime: '42 min',
    });
    expect(out.map((t) => t.field)).toEqual(['distance', 'workTime', 'dryland', 'rest']);
  });

  // `**5.600 m · 13 min 10 s de pausa conocida.**` — sin seco ni trabajo declarados.
  it('omite los totales que la sesión no declara', () => {
    const out = orderSessionTotals({
      distance: '5.600 m',
      rest: '13 min 10 s',
    });
    expect(out.map((t) => t.field)).toEqual(['distance', 'rest']);
  });
});
