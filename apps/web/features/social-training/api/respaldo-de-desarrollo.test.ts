// El respaldo al fixture, y su registro.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PRUEBA
//
// `respaldoDeDesarrollo()` es el tapón que escondió, durante quién sabe cuánto, que los
// cinco ficheros de handlers MSW de social-training no estaban registrados: las pantallas
// servían el fixture y se veían perfectas. El `console.warn` que ya había no lo evitó,
// porque nadie mira la consola cuando la pantalla se ve bien.
//
// Aquí se comprueban las tres cosas de las que depende el aviso visible que lo sustituye:
// que en producción NO se traga el error, que anota el endpoint caído, y que no dispara un
// render por cada intento fallido.

import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  endpointsConRespaldo,
  respaldoDeDesarrollo,
  suscribirseAlRespaldo,
} from './respaldo-de-desarrollo';

const FIXTURE = { items: ['del fixture'] };

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('respaldoDeDesarrollo', () => {
  it('en desarrollo devuelve el fixture y lo ANOTA', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {
      /* mock */
    });

    expect(respaldoDeDesarrollo(new Error('500'), FIXTURE, 'challenges')).toBe(FIXTURE);
    expect(endpointsConRespaldo()).toContain('challenges');
  });

  it('CONTROL · en PRODUCCIÓN relanza, no sirve el fixture', () => {
    // Es la mitad que de verdad importa: en producción, tragarse el error convierte una
    // avería en una mentira — la pantalla enseñaría clubes inventados como si fueran los
    // datos del usuario, y el estado de error que cada vista tiene construido no se
    // vería nunca.
    vi.stubEnv('NODE_ENV', 'production');
    const error = new Error('500');

    expect(() => respaldoDeDesarrollo(error, FIXTURE, 'groups')).toThrow(error);
    // Y no lo anota: en producción no hay ningún aviso que pintar.
    expect(endpointsConRespaldo()).not.toContain('groups');
  });

  it('avisa a quien escucha, y SÓLO cuando el endpoint es nuevo', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {
      /* mock */
    });
    const alCambiar = vi.fn();
    const dejarDeEscuchar = suscribirseAlRespaldo(alCambiar);

    respaldoDeDesarrollo(new Error('x'), FIXTURE, 'events');
    expect(alCambiar).toHaveBeenCalledTimes(1);

    // El mismo endpoint fallando otra vez NO vuelve a avisar: un endpoint caído falla en
    // cada refresco, y sin esta guarda cada intento dispararía un render.
    respaldoDeDesarrollo(new Error('x'), FIXTURE, 'events');
    expect(alCambiar).toHaveBeenCalledTimes(1);

    // Uno distinto sí.
    respaldoDeDesarrollo(new Error('x'), FIXTURE, 'routes');
    expect(alCambiar).toHaveBeenCalledTimes(2);

    dejarDeEscuchar();
    respaldoDeDesarrollo(new Error('x'), FIXTURE, 'gamification');
    expect(alCambiar).toHaveBeenCalledTimes(2);
  });

  it('la lista es la MISMA referencia si nada ha cambiado', () => {
    // `useSyncExternalStore` vuelve a leer en cada render y entra en bucle infinito si
    // la instantánea cambia de identidad sin que haya cambiado nada. Es el fallo clásico
    // de esta API y no lanza: cuelga la pestaña.
    vi.spyOn(console, 'warn').mockImplementation(() => {
      /* mock */
    });
    respaldoDeDesarrollo(new Error('x'), FIXTURE, 'challenges');

    const primera = endpointsConRespaldo();
    expect(endpointsConRespaldo()).toBe(primera);

    // Y con el MISMO endpoint otra vez tampoco cambia.
    respaldoDeDesarrollo(new Error('x'), FIXTURE, 'challenges');
    expect(endpointsConRespaldo()).toBe(primera);
  });
});
