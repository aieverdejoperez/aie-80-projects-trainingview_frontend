// Las fechas de las integraciones no pueden envejecer solas.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL FALLO
//
// El fixture traía `lastSyncAt: "2024-05-15T08:30:00Z"` clavado. En pantalla se leía
// «Última sincronización: 15 may 2024» —dos años atrás— dentro de una tarjeta que a la vez
// anunciaba CONECTADO. Un dato que envejece solo es el mismo fallo que tenía el día del
// inicio, y aquí encima contradice al estado que la propia tarjeta afirma.
//
// El fixture guarda ahora CUÁNTO HACE y el instante se calcula al servir. Se calcula en cada
// petición y no al importar el módulo: hacerlo una vez volvería a congelarlo, sólo que en el
// arranque del proceso en vez de en 2024. Ése es el caso de CONTROL.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { conFechasVivas } from './handlers';

const estado = (extra: Record<string, unknown> = {}) => ({
  integrations: [
    {
      provider: 'garmin',
      connected: true,
      lastSyncMinutesAgo: 47,
      connectedDaysAgo: 132,
      ...extra,
    },
    { provider: 'strava', connected: false },
  ],
});

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

/** El instante de la primera integración, para no repetir el camino. */
const sincroniaDe = (e: ReturnType<typeof estado>) =>
  (conFechasVivas(e).integrations[0] as { lastSyncAt: string | null }).lastSyncAt;

describe('las fechas de las integraciones', () => {
  it('se calculan desde el reloj, no salen del fixture', () => {
    vi.setSystemTime(new Date('2026-08-29T12:00:00Z'));
    // 47 minutos antes de las 12:00.
    expect(sincroniaDe(estado())).toBe('2026-08-29T11:13:00.000Z');
  });

  it('CONTROL · al mover el reloj, la fecha se MUEVE', () => {
    // Es la que de verdad importa: con el instante calculado una sola vez al importar el
    // módulo, las dos lecturas darían lo mismo y la prueba de arriba seguiría pasando.
    vi.setSystemTime(new Date('2026-08-29T12:00:00Z'));
    const antes = sincroniaDe(estado());

    vi.setSystemTime(new Date('2026-11-29T12:00:00Z'));
    const despues = sincroniaDe(estado());

    expect(despues).not.toBe(antes);
    expect(despues?.slice(0, 7)).toBe('2026-11');
  });

  it('sin dato de sincronización se dice `null`, no una fecha inventada', () => {
    vi.setSystemTime(new Date('2026-08-29T12:00:00Z'));
    const r = conFechasVivas(estado()).integrations[1] as {
      lastSyncAt: string | null;
      connectedAt: string | null;
    };
    expect(r.lastSyncAt).toBeNull();
    expect(r.connectedAt).toBeNull();
  });

  it('los campos internos NO viajan al cliente', () => {
    // `lastSyncMinutesAgo` es un detalle del mock. El contrato es `.strict()`: si se colara,
    // el `.parse()` tumbaría la pantalla entera de integraciones.
    vi.setSystemTime(new Date('2026-08-29T12:00:00Z'));
    const primera = conFechasVivas(estado()).integrations[0];
    expect(primera).not.toHaveProperty('lastSyncMinutesAgo');
    expect(primera).not.toHaveProperty('connectedDaysAgo');
  });

  it('un estado sin lista se devuelve tal cual, sin romperse', () => {
    vi.setSystemTime(new Date('2026-08-29T12:00:00Z'));
    const raro = { otraCosa: 1 };
    expect(conFechasVivas(raro)).toBe(raro);
  });
});
