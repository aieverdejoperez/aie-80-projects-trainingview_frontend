// Todo nombre de icono que emite el mapper del home TIENE que existir en `ICON_MAP`.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE ESTA PRUEBA
//
// El mapper emitía `'watch'` y `'share-2'` para la tira de dispositivos. Ninguno de los
// dos está en `components/ui/icon.tsx`, así que `Icon` caía a su reserva —un `Square`
// vacío— y la fila salía con cuadraditos grises en vez de iconos. Es lo primero que se ve
// al entrar en el home, y llevaba ahí sin que saltara nada.
//
// Y no saltaba porque el contrato NO PUEDE cazarlo: `HomeDeviceSchema.icon` es
// `z.string().min(1)` (dashboard.contract.ts:490), así que `'pepito'` pasa el `parse()`
// igual de bien que `'device'`. Zod valida que sea un texto, no que sea un icono que
// exista. Esta prueba es la que cierra ese hueco.
//
// Es la misma clase de fallo que el `layers` de `/cases` y el `'semana'` del contexto de
// SIKU: un nombre inventado que compila, pasa el esquema y falla en silencio en pantalla.

import { describe, expect, it } from 'vitest';

import { ICON_MAP } from '@/components/ui/icon';
import { mapHomeDashboard } from '@/features/home/api/mappers/dashboard.mapper';

/** Los dos proveedores que `ProviderCatalog.cs` declara, más uno desconocido a propósito. */
const DTO_CON_DISPOSITIVOS = {
  devices: [
    {
      provider: 'garmin',
      connected: true,
      lastSyncAtUtc: '2026-08-27T09:00:00Z',
    },
    {
      provider: 'strava',
      connected: true,
      lastSyncAtUtc: '2026-08-27T10:30:00Z',
    },
    {
      provider: 'proveedor-que-no-existe',
      connected: false,
      lastSyncAtUtc: null,
    },
  ],
} as unknown as Parameters<typeof mapHomeDashboard>[0];

describe('mapHomeDashboard · los iconos que emite existen de verdad', () => {
  it('cada icono de dispositivo es una clave real de ICON_MAP', () => {
    const nombres = mapHomeDashboard(DTO_CON_DISPOSITIVOS).devices.map((d) => d.icon);

    expect(nombres.length).toBeGreaterThan(0);
    for (const nombre of nombres) {
      // El mensaje dice el nombre culpable: si esto falla, no hay que ir a buscarlo.
      expect(Object.keys(ICON_MAP), `icono inexistente: "${nombre}"`).toContain(nombre);
    }
  });

  it('un proveedor desconocido cae al genérico, no a un nombre inventado', () => {
    const devices = mapHomeDashboard(DTO_CON_DISPOSITIVOS).devices;
    const desconocido = devices.find((d) => d.id === 'proveedor-que-no-existe');

    expect(desconocido?.icon).toBe('plug');
    expect(Object.keys(ICON_MAP)).toContain('plug');
  });

  it('un dispositivo NO conectado no se anuncia como conectado', () => {
    const devices = mapHomeDashboard(DTO_CON_DISPOSITIVOS).devices;
    const caido = devices.find((d) => d.connected === false);

    // Antes ponía «Conectado» pasara lo que pasara: un dispositivo caído se leía como si
    // estuviera al día.
    expect(caido?.detail).toBe('Sin conectar');
  });

  it('devicesSyncLabel trae la sincronización MÁS RECIENTE, no la primera', () => {
    const mapeado = mapHomeDashboard(DTO_CON_DISPOSITIVOS);

    // El mapper no devolvía este campo en absoluto, así que «Última sincronización» no se
    // pintaba nunca. De las dos fechas del DTO tiene que ganar la de las 10:30.
    expect(mapeado.devicesSyncLabel).toBe('2026-08-27T10:30:00Z');
  });
});
