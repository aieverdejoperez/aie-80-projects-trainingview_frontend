// Quién ha publicado hoy — Figma S1 (`19135:7401`, nodo `19135:7425`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PRUEBA
//
// La tira dice «hoy» y el subtítulo de la cabecera dice «N de hoy». Los dos salen de la
// MISMA función a propósito, así que un error aquí sale por partida doble y con dos
// números que se contradicen en la misma pantalla.
//
// Los tres fallos que tiene siempre un filtro de «hoy», y ninguno de ellos lanza:
//
//   · Se compara `iso.slice(0, 10)` con la fecha local. A la 01:00 de Madrid en verano,
//     una publicación de hace diez minutos tiene fecha de AYER en UTC y desaparece de la
//     tira justo cuando es más nueva.
//   · La misma persona sale tres veces porque ha publicado tres veces.
//   · Una fecha ilegible («», «mañana», un campo que llegó vacío) se cuela como válida
//     porque `new Date('x')` no lanza: devuelve `Invalid Date` y sigue.

import { describe, expect, it } from 'vitest';

import type { FeedItem } from '@/features/feed/api/contracts/feed.contract';
import { autoresDeHoy } from '@/features/feed/components/momentos-de-hoy';

/** Un item mínimo: sólo importan el autor y la fecha. */
function item(id: string, autorId: string, nombre: string, createdAtUtc: string): FeedItem {
  return {
    id,
    author: { id: autorId, name: nombre },
    kind: 'activity',
    createdAtUtc,
    likeCount: 0,
    commentCount: 0,
    likedByMe: false,
  };
}

/** Un ISO con el desfase local incluido, para la hora que se pida de ESE día. */
function localISO(base: Date, horas: number, minutos = 0): string {
  const d = new Date(base);
  d.setHours(horas, minutos, 0, 0);
  return d.toISOString();
}

const AHORA = new Date('2026-08-28T13:00:00');
const AYER = new Date('2026-08-27T13:00:00');

describe('autoresDeHoy', () => {
  it('devuelve a quien ha publicado hoy', () => {
    const r = autoresDeHoy([item('1', 'a', 'Ana Ferrer', localISO(AHORA, 9))], AHORA);
    expect(r.map((p) => p.nombre)).toEqual(['Ana Ferrer']);
  });

  it('CONTROL · a quien publicó ayer NO lo devuelve', () => {
    // Sin este caso, una función que devolviera SIEMPRE todos los autores pasaría el
    // caso de arriba y la tira diría «hoy» sobre gente de la semana pasada.
    const r = autoresDeHoy([item('1', 'a', 'Ana Ferrer', localISO(AYER, 9))], AHORA);
    expect(r).toEqual([]);
  });

  it('no repite persona, y cuenta cuántas ha publicado', () => {
    const r = autoresDeHoy(
      [
        item('1', 'a', 'Ana Ferrer', localISO(AHORA, 9)),
        item('2', 'a', 'Ana Ferrer', localISO(AHORA, 11)),
        item('3', 'b', 'Sergi Bosch', localISO(AHORA, 10)),
      ],
      AHORA,
    );

    expect(r).toHaveLength(2);
    expect(r[0]?.cuantas).toBe(2);
    expect(r[1]?.cuantas).toBe(1);
  });

  it('guarda el id de la PRIMERA publicación de esa persona, que es a donde salta el ancla', () => {
    const r = autoresDeHoy(
      [
        item('reciente', 'a', 'Ana Ferrer', localISO(AHORA, 11)),
        item('vieja', 'a', 'Ana Ferrer', localISO(AHORA, 9)),
      ],
      AHORA,
    );
    // El muro llega ordenado de más nuevo a más viejo, así que la primera que se ve de
    // cada persona es su publicación más reciente: es la que tiene sentido enseñar.
    expect(r[0]?.itemId).toBe('reciente');
  });

  it('la medianoche local cuenta como hoy, y las 23:59 de ayer no', () => {
    // El caso que rompe la comparación por texto ISO: con desfase +02:00, las 00:30
    // locales de hoy son las 22:30 UTC de AYER.
    const r = autoresDeHoy(
      [
        item('1', 'a', 'De hoy a las 00:30', localISO(AHORA, 0, 30)),
        item('2', 'b', 'De ayer a las 23:59', localISO(AYER, 23, 59)),
      ],
      AHORA,
    );
    expect(r.map((p) => p.nombre)).toEqual(['De hoy a las 00:30']);
  });

  it('una fecha ilegible no cuenta como hoy', () => {
    // `new Date('mañana')` no lanza: devuelve Invalid Date, y todas sus comparaciones
    // son falsas menos las que uno no espera.
    const r = autoresDeHoy(
      [item('1', 'a', 'Ana Ferrer', 'mañana'), item('2', 'b', 'Sin fecha', '')],
      AHORA,
    );
    expect(r).toEqual([]);
  });

  it('sin publicaciones, nadie', () => {
    expect(autoresDeHoy([], AHORA)).toEqual([]);
  });
});
