// Cómo se lee un reto — el cálculo del S8 (`19151:7807`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PRUEBA
//
// `ritmoNecesario()` es la única cifra de la pantalla de detalle que contesta a la
// pregunta por la que alguien abre un reto: «¿llego?». Y es la clase de función que se
// escribe en dos líneas y falla en los bordes sin que nada lance: una división entre los
// días que quedan cuando quedan cero, un ritmo positivo sobre un reto ya conseguido, o un
// «necesitas 12 km/día» sobre uno que terminó ayer.
//
// Los tres casos en los que NO debe decir nada están abajo uno a uno, porque son los tres
// que producen una frase que suena a dato y es falsa.

import { describe, expect, it } from 'vitest';

import {
  cantidad,
  colorBarra,
  diasRestantes,
  plazoHasta,
  porcentaje,
  ritmoNecesario,
} from './reto';

const AHORA = new Date('2026-08-28T09:00:00Z');
/** Diez días después de `AHORA`. */
const EN_10_DIAS = '2026-09-07T09:00:00+00:00';

describe('ritmoNecesario', () => {
  it('dice lo que falta y a qué ritmo hay que ir', () => {
    const r = ritmoNecesario(100, 200, EN_10_DIAS, AHORA);
    expect(r).not.toBeNull();
    expect(r?.falta).toBe(100);
    expect(r?.dias).toBe(10);
    expect(r?.porDia).toBe(10);
  });

  it('NO dice nada si el reto no informa de avance', () => {
    // Con `progress` ausente, «te faltan 200 km» sería una afirmación sobre algo que no
    // se sabe: podrías llevar 190.
    expect(ritmoNecesario(null, 200, EN_10_DIAS, AHORA)).toBeNull();
    expect(ritmoNecesario(undefined, 200, EN_10_DIAS, AHORA)).toBeNull();
  });

  it('NO dice nada si el reto YA está conseguido', () => {
    // Con la meta pasada, la resta da negativo y saldría «te faltan -20 km».
    expect(ritmoNecesario(220, 200, EN_10_DIAS, AHORA)).toBeNull();
    expect(ritmoNecesario(200, 200, EN_10_DIAS, AHORA)).toBeNull();
  });

  it('NO dice nada si el plazo ya ha terminado', () => {
    // Es el peor de los tres: una división entre cero o entre un número negativo da
    // `Infinity` o un ritmo al revés, y «necesitas 12 km/día» sobre un reto que acabó
    // ayer se lee como si todavía se pudiera hacer algo.
    expect(ritmoNecesario(100, 200, '2026-08-27T09:00:00+00:00', AHORA)).toBeNull();
    expect(ritmoNecesario(100, 200, '2026-08-28T09:00:00+00:00', AHORA)).toBeNull();
  });

  it('CONTROL · una meta a cero no divide entre cero', () => {
    expect(ritmoNecesario(0, 0, EN_10_DIAS, AHORA)).toBeNull();
  });

  it('una fecha ilegible no cuenta como plazo abierto', () => {
    // `new Date("mañana")` no lanza: devuelve Invalid Date y todas sus comparaciones
    // son falsas menos las que uno no espera.
    expect(ritmoNecesario(100, 200, 'mañana', AHORA)).toBeNull();
  });
});

describe('plazoHasta y diasRestantes', () => {
  it('cuenta los días que faltan', () => {
    expect(diasRestantes(EN_10_DIAS, AHORA)).toBe(10);
    expect(plazoHasta(EN_10_DIAS, AHORA)).toBe('Quedan 10 días');
  });

  it('el último día se dice distinto', () => {
    expect(plazoHasta('2026-08-29T09:00:00+00:00', AHORA)).toBe('Último día');
  });

  it('pasado el plazo, terminado', () => {
    expect(plazoHasta('2026-08-01T09:00:00+00:00', AHORA)).toBe('Terminado');
  });

  it('CONTROL · una fecha ilegible no dice «Terminado»', () => {
    // Decir «Terminado» de un reto cuya fecha no se entiende es afirmar algo falso; se
    // devuelve vacío y quien pinta decide no enseñar nada.
    expect(plazoHasta('x', AHORA)).toBe('');
    expect(diasRestantes('x', AHORA)).toBeNull();
  });
});

describe('cantidad', () => {
  it('los metros se leen en kilómetros', () => {
    // El backend manda metros y minutos; nadie lee su reto en 200000 m.
    expect(cantidad(200000, 'm')).toBe('200 km');
    expect(cantidad(84500, 'm')).toBe('84,5 km');
  });

  it('los minutos se leen en horas', () => {
    expect(cantidad(900, 'min')).toBe('15 h');
  });

  it('CONTROL · por debajo del umbral NO se convierte', () => {
    // 800 m son 800 m, no «0,8 km»: convertir siempre haría ilegible lo pequeño.
    expect(cantidad(800, 'm')).toBe('800 m');
    expect(cantidad(45, 'min')).toBe('45 min');
  });

  it('las sesiones concuerdan en singular', () => {
    expect(cantidad(1, 'sessions')).toBe('1 sesión');
    expect(cantidad(20, 'sessions')).toBe('20 sesiones');
  });
});

describe('porcentaje y color', () => {
  it('sin avance informado devuelve null, no cero', () => {
    // Pintar «0 %» donde no se sabe es afirmar que no has hecho nada.
    expect(porcentaje(null, 200)).toBeNull();
    expect(porcentaje(0, 200)).toBe(0);
  });

  it('no se pasa de 100 ni baja de 0', () => {
    expect(porcentaje(300, 200)).toBe(100);
    expect(porcentaje(-5, 200)).toBe(0);
  });

  it('CONTROL · los tres tramos de color son DISTINTOS', () => {
    // Si los tres devolvieran lo mismo, el color no diría nada y daría igual tenerlo.
    const bajo = colorBarra(10);
    const medio = colorBarra(50);
    const alto = colorBarra(90);
    expect(new Set([bajo, medio, alto]).size).toBe(3);
  });
});
