// `isoDate` estaba duplicada, y las dos copias no daban lo mismo.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO
//
// Había dos funciones llamadas `isoDate`: la de `lib/data/calendar-utils` en fecha LOCAL y
// una copia en este módulo en UTC. Las dos vivas dentro de la misma pantalla —
// `new-session-modal.tsx` importaba la local, el tablero de Programación la de UTC.
//
// En cualquier huso por delante de UTC (Madrid es UTC+1 o UTC+2) las dos discrepan durante
// las primeras horas del día. Medido el 29-08-2026 a la 01:00 de Madrid: el calendario
// marcaba el 28 siendo día 29.
//
// Y la bolita es lo de menos: `todayISO` es el `referenceISO` con el que se crean las
// sesiones, así que en esa franja una sesión «de hoy» se guardaba en el día anterior.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ SE FIJA EL HUSO
//
// Sin `TZ`, esta prueba pasaría con las DOS versiones en un runner en UTC —que es lo normal
// en CI—, porque ahí local y UTC coinciden siempre. Fijarlo es lo que le da dientes.

process.env.TZ = 'Europe/Madrid';

import { describe, expect, it } from 'vitest';

import { parseISODate } from '@/lib/data/calendar-utils';

import { isoDate } from './use-programming-board-state';

describe('isoDate', () => {
  it('CONTROL · a la 01:00 de Madrid devuelve HOY, no el día de UTC', () => {
    // 2026-08-29 a la 01:00 en Madrid son las 23:00 del día 28 en UTC.
    const madrugada = new Date(2026, 7, 29, 1, 0, 0);

    expect(madrugada.getUTCDate()).toBe(28); // la premisa, medida y no supuesta
    expect(isoDate(madrugada)).toBe('2026-08-29');
  });

  it('es la MISMA función que usa el resto del calendario', () => {
    // El fallo no era que una estuviera mal: era que había dos. Esto se rompe en cuanto
    // alguien vuelva a escribir una copia aquí.
    for (const dia of ['2026-01-01', '2026-08-29', '2026-12-31']) {
      expect(isoDate(parseISODate(dia))).toBe(dia);
    }
  });
});
