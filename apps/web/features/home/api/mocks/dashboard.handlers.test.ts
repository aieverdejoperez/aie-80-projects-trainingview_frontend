// El día que enseña el inicio no puede quedarse congelado.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO QUE ESTA PRUEBA IMPIDE QUE VUELVA
//
// `PRIMER_DIA` y `CON_DATOS` eran objetos de módulo con `new Date()` dentro. Un objeto de
// módulo se evalúa UNA VEZ, al importarlo, así que «hoy» se congelaba en el instante del
// arranque y no volvía a moverse.
//
// Medido en pantalla el 29-08-2026, con el servidor levantado el día 28: la tira «Esta
// semana» del inicio marcaba en lima el VIERNES 28 siendo sábado 29. Pasada la medianoche
// la aplicación entera miente sobre qué día es, y no lo dice de ninguna manera: la tira se
// ve perfecta, sólo que señalando ayer.
//
// Y no era sólo cosa del servidor de desarrollo. En beta buena parte de la app la sirve MSW
// desde el navegador, así que una pestaña abierta desde ayer arrastra el mismo día viejo.
//
// El caso de CONTROL —el que tiene que cambiar— es el segundo `it`: dos lecturas con el
// reloj movido entre medias. Con los objetos de módulo devuelve dos veces lo mismo.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { conDatos, hoyLocal, primerDia } from './dashboard.handlers';

/** La fecha de calendario local, que es la que se compara contra el reloj de quien mira. */
function fechaLocal(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('el día del mock del inicio', () => {
  it('`referenceDate` es HOY, no el día en que se importó el módulo', () => {
    const cuando = new Date(2026, 7, 29, 10, 0, 0);
    vi.setSystemTime(cuando);

    expect(primerDia().referenceDate).toBe('2026-08-29');
    expect(conDatos().referenceDate).toBe('2026-08-29');
  });

  it('CONTROL · al pasar la medianoche la fecha CAMBIA', () => {
    // Ésta es la que de verdad importa: con los objetos de módulo las dos lecturas daban
    // exactamente el mismo día y la prueba anterior seguía pasando por casualidad, porque
    // el día importado coincidía con el día del reloj.
    vi.setSystemTime(new Date(2026, 7, 28, 23, 59, 0));
    const antes = conDatos().referenceDate;

    vi.setSystemTime(new Date(2026, 7, 29, 0, 1, 0));
    const despues = conDatos().referenceDate;

    expect(antes).toBe('2026-08-28');
    expect(despues).toBe('2026-08-29');
    expect(despues).not.toBe(antes);
  });

  it('la semana se recalcula: el lunes se mueve con el día', () => {
    vi.setSystemTime(new Date(2026, 7, 29, 12, 0, 0)); // sábado
    expect(conDatos().week?.days[0]?.date).toBe('2026-08-24');

    vi.setSystemTime(new Date(2026, 8, 2, 12, 0, 0)); // miércoles de la semana siguiente
    expect(conDatos().week?.days[0]?.date).toBe('2026-08-31');
  });

  it('la fecha es LOCAL, no UTC', () => {
    // A las 00:30 de Madrid en verano (UTC+2) todavía es el día ANTERIOR en UTC.
    // `toISOString().slice(0, 10)` devolvía ese día anterior, y el mapper lo comparaba
    // contra el reloj local del navegador: un día de desfase, la bolita en la casilla
    // equivocada durante las dos primeras horas de cada día.
    const madrugada = new Date(2026, 7, 29, 0, 30, 0);
    vi.setSystemTime(madrugada);

    expect(hoyLocal()).toBe(fechaLocal(madrugada));
    expect(hoyLocal()).toBe('2026-08-29');
  });
});
