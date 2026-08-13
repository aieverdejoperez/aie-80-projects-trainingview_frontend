// Test de MOCKS + CONTRATO — zonas y subzonas de intensidad del perfil deportivo.
//
// Este archivo es la ESPECIFICACIÓN EJECUTABLE de lo que backend tiene que
// implementar. El mock no es un devolvedor de JSON: implementa la semántica, y aquí
// se fija cuál es. Si backend la reproduce, el frontend se conecta cambiando una
// bandera; si no, este test dice exactamente dónde discrepa.
//
// Lo que se fija:
//  · el criterio de aceptación de siempre: editar una zona PERSISTE (antes, la tabla
//    escribía en un useState y el cambio moría ahí);
//  · lo que el OpenAPI no cuenta: el PUT responde con la LISTA COMPLETA de zonas
//    (Z1 de zones.contract.ts) y el error viaja como 400 `{ errorCode, errorMessage }`;
//  · lo NUEVO del rediseño 19742:38 — subzonas, alta y baja de zona, la métrica
//    `load_factor` y el guardado en lote TODO-O-NADA.
//
// Patrón: server msw/node por archivo + imports dinámicos tras fijar la base URL
// (handlers y apiClient la resuelven al cargar el módulo). Igual que
// features/messaging/api/mocks/messaging.handlers.test.ts.
//
// 📘 Guía completa para backend: apps/web/docs/specs/ZONES_BACKEND_ALIGNMENT.md

import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const server = setupServer();

const SPORT_PROFILE_ID = '22222222-2222-4222-8222-222222222222';
/** Pulso · Z2 (subzona única) — el id que declara el fixture. */
const HR_ZONE_2 = 'aaaa2100-0000-4000-8000-000000000012';

type ZonesContract = typeof import('../contracts/zones.contract');
let contract: ZonesContract;

beforeAll(async () => {
  process.env.NEXT_PUBLIC_API_BASE_URL = 'http://localhost/api/v1';
  const { userProfileHandlers } = await import('./handlers');
  contract = await import('../contracts/zones.contract');
  server.use(...userProfileHandlers);
  server.listen({ onUnhandledRequest: 'error' });
});

afterAll(() => {
  server.close();
  process.env.NEXT_PUBLIC_API_BASE_URL = undefined;
});

/** Cuenta subzonas distintas de una zona, mirando una sola métrica. */
function subzoneIndicesOf(
  zones: readonly {
    metricCode: string;
    zoneNumber: number;
    subzoneIndex: number;
  }[],
  zoneNumber: number,
): number[] {
  return zones
    .filter((zone) => zone.metricCode === 'hr' && zone.zoneNumber === zoneNumber)
    .map((zone) => zone.subzoneIndex)
    .sort((a, b) => a - b);
}

describe('zonas · lectura y edición unitaria (mock alineado con el C# real)', () => {
  it('GET devuelve zonas que cumplen el contrato, ordenadas por (metricCode, zoneNumber, subzoneIndex)', async () => {
    const zones = await contract.getSportZones(SPORT_PROFILE_ID);

    expect(zones.length).toBeGreaterThan(0);
    expect(() => contract.UserIntensityZoneListSchema.parse(zones)).not.toThrow();

    const keys = zones.map(
      (zone) =>
        `${zone.metricCode}#${String(zone.zoneNumber).padStart(3, '0')}#${zone.subzoneIndex}`,
    );
    expect([...keys].sort()).toEqual(keys);
  });

  it('la métrica FACTOR DE CARGA es una métrica más del catálogo, con su rango por zona', async () => {
    const zones = await contract.getSportZones(SPORT_PROFILE_ID);
    const loadFactor = zones.filter((zone) => zone.metricCode === contract.LOAD_FACTOR_METRIC_CODE);

    // No es un campo nuevo ni la carga derivada de una sesión: es 'load_factor', con
    // su fila por zona igual que 'hr' o 'power'. Ver Z4 en zones.contract.ts.
    expect(loadFactor.length).toBeGreaterThan(0);
    expect(loadFactor.every((zone) => typeof zone.upperValue === 'number')).toBe(true);
  });

  it('un payload SIN subzoneIndex (el que sirve el backend hoy) parsea como subzona 1', () => {
    // Retrocompatibilidad de Z5: la pantalla nueva funciona contra el backend viejo.
    const legacy = contract.UserIntensityZoneSchema.parse({
      zoneId: '11111111-1111-4111-8111-111111111111',
      sportId: 1,
      metricCode: 'hr',
      zoneNumber: 1,
      zoneName: 'Recuperación',
      zoneColorHex: '#3DC34D',
      lowerValue: null,
      upperValue: 113,
      source: 'template',
    });
    expect(legacy.subzoneIndex).toBe(1);
  });

  it('editar una zona PERSISTE: un GET posterior devuelve el valor guardado', async () => {
    const saved = await contract.updateSportZone({
      sportProfileId: SPORT_PROFILE_ID,
      zoneId: HR_ZONE_2,
      body: {
        zoneName: 'Fondo largo',
        zoneColorHex: '#123abc',
        lowerValue: 118,
        upperValue: 134,
      },
    });

    // Z1: la respuesta del PUT es el SET COMPLETO, no la zona editada.
    expect(saved.length).toBeGreaterThan(1);

    const reread = await contract.getSportZones(SPORT_PROFILE_ID);
    const zone = reread.find((candidate) => candidate.zoneId === HR_ZONE_2);
    expect(zone).toBeDefined();
    expect(zone?.zoneName).toBe('Fondo largo');
    expect(zone?.lowerValue).toBe(118);
    expect(zone?.upperValue).toBe(134);
    // El backend normaliza el hex a mayúsculas y marca la zona como editada por el usuario.
    expect(zone?.zoneColorHex).toBe('#123ABC');
    expect(zone?.source).toBe('user');
  });

  it('un límite vacío se persiste como null (zona sin tope), no como 0', async () => {
    await contract.updateSportZone({
      sportProfileId: SPORT_PROFILE_ID,
      zoneId: HR_ZONE_2,
      body: {
        zoneName: 'Fondo largo',
        zoneColorHex: '#123abc',
        lowerValue: 118,
        upperValue: null,
      },
    });

    const zones = await contract.getSportZones(SPORT_PROFILE_ID);
    expect(zones.find((zone) => zone.zoneId === HR_ZONE_2)?.upperValue).toBeNull();
  });

  it('el 400 del backend llega normalizado con su mensaje, no como error opaco', async () => {
    await expect(
      contract.updateSportZone({
        sportProfileId: SPORT_PROFILE_ID,
        zoneId: '99999999-9999-4999-8999-999999999999',
        body: {
          zoneName: 'Inexistente',
          zoneColorHex: '#123abc',
          lowerValue: null,
          upperValue: null,
        },
      }),
    ).rejects.toMatchObject({
      code: 'zone_not_found',
      message: 'La zona no existe.',
    });
  });

  it('el contrato bloquea el hex de 4 caracteres que el repositorio rechazaría (Z2)', () => {
    expect(() =>
      contract.UpdateIntensityZoneRequestSchema.parse({
        zoneName: 'Umbral',
        zoneColorHex: '#abc',
        lowerValue: null,
        upperValue: null,
      }),
    ).toThrow();
  });

  it('perfil deportivo desconocido → error de negocio, no excepción de red', async () => {
    await expect(
      contract.getSportZones('33333333-3333-4333-8333-333333333333'),
    ).rejects.toMatchObject({ code: 'sport_profile_not_found' });
  });
});

describe('zonas · guardado en LOTE (todo-o-nada)', () => {
  it('un solo PUT guarda filas de VARIAS métricas a la vez', async () => {
    const before = await contract.getSportZones(SPORT_PROFILE_ID);
    const hr = before.find((zone) => zone.metricCode === 'hr' && zone.zoneNumber === 3)!;
    const power = before.find((zone) => zone.metricCode === 'power' && zone.zoneNumber === 3)!;

    const saved = await contract.saveZonesBatch({
      sportProfileId: SPORT_PROFILE_ID,
      body: {
        rows: [
          {
            zoneId: hr.zoneId,
            zoneName: hr.zoneName,
            zoneColorHex: hr.zoneColorHex,
            lowerValue: 133,
            upperValue: 149,
          },
          {
            zoneId: power.zoneId,
            zoneName: power.zoneName,
            zoneColorHex: power.zoneColorHex,
            lowerValue: 161,
            upperValue: 182,
          },
        ],
      },
    });

    // Igual que el PUT unitario: responde con el set completo ya persistido.
    expect(saved.length).toBe(before.length);
    const reread = await contract.getSportZones(SPORT_PROFILE_ID);
    expect(reread.find((zone) => zone.zoneId === hr.zoneId)?.upperValue).toBe(149);
    expect(reread.find((zone) => zone.zoneId === power.zoneId)?.upperValue).toBe(182);
  });

  it('si UNA fila del lote es inválida NO se escribe NINGUNA', async () => {
    const before = await contract.getSportZones(SPORT_PROFILE_ID);
    const good = before.find((zone) => zone.metricCode === 'hr' && zone.zoneNumber === 5)!;

    await expect(
      contract.saveZonesBatch({
        sportProfileId: SPORT_PROFILE_ID,
        body: {
          rows: [
            {
              zoneId: good.zoneId,
              zoneName: good.zoneName,
              zoneColorHex: good.zoneColorHex,
              lowerValue: 1,
              upperValue: 2,
            },
            {
              // Zona inexistente: el lote entero se cae.
              zoneId: '99999999-9999-4999-8999-999999999999',
              zoneName: 'Fantasma',
              zoneColorHex: '#123ABC',
              lowerValue: null,
              upperValue: null,
            },
          ],
        },
      }),
    ).rejects.toMatchObject({ code: 'zone_not_found' });

    // Un guardado a medias deja al entrenador con zonas que se pisan sin saberlo.
    const after = await contract.getSportZones(SPORT_PROFILE_ID);
    expect(after.find((zone) => zone.zoneId === good.zoneId)?.upperValue).toBe(good.upperValue);
  });

  it('el contrato rechaza un lote vacío antes de tocar la red', async () => {
    await expect(
      contract.saveZonesBatch({
        sportProfileId: SPORT_PROFILE_ID,
        body: { rows: [] },
      }),
    ).rejects.toThrow();
  });
});

describe('zonas · estructura (alta y baja de zona y de subzona)', () => {
  it('el alta de ZONA crea una fila POR MÉTRICA, con una sola subzona y sin límites', async () => {
    const before = await contract.getSportZones(SPORT_PROFILE_ID);
    const metrics = new Set(before.map((zone) => zone.metricCode));
    const maxZone = Math.max(...before.map((zone) => zone.zoneNumber));

    const after = await contract.createSportZoneGroup(SPORT_PROFILE_ID);
    const created = after.filter((zone) => zone.zoneNumber === maxZone + 1);

    expect(new Set(created.map((zone) => zone.metricCode))).toEqual(metrics);
    expect(created.every((zone) => zone.subzoneIndex === 1)).toBe(true);
    expect(created.every((zone) => zone.lowerValue === null && zone.upperValue === null)).toBe(
      true,
    );
    // Una zona a medias entre métricas sería una fila con huecos que nadie sabe leer.
    expect(created.length).toBe(metrics.size);

    await contract.deleteSportZoneGroup({
      sportProfileId: SPORT_PROFILE_ID,
      zoneNumber: maxZone + 1,
    });
  });

  it('la baja de ZONA NO renumera las supervivientes: deja hueco a propósito', async () => {
    const created = await contract.createSportZoneGroup(SPORT_PROFILE_ID);
    const newNumber = Math.max(...created.map((zone) => zone.zoneNumber));

    // Se borra una zona INTERMEDIA (Z2), no la última.
    const after = await contract.deleteSportZoneGroup({
      sportProfileId: SPORT_PROFILE_ID,
      zoneNumber: 2,
    });
    const numbers = [...new Set(after.map((zone) => zone.zoneNumber))].sort((a, b) => a - b);

    expect(numbers).not.toContain(2);
    // Z3 sigue siendo Z3: `zoneNumber` es la identidad de la zona (su color, su
    // significado en los gráficos), no su posición en la lista.
    expect(numbers).toContain(3);

    await contract.deleteSportZoneGroup({
      sportProfileId: SPORT_PROFILE_ID,
      zoneNumber: newNumber,
    });
  });

  it('el alta de SUBZONA asigna el índice siguiente y clona nombre y color de la zona', async () => {
    const before = await contract.getSportZones(SPORT_PROFILE_ID);
    const template = before.find((zone) => zone.metricCode === 'hr' && zone.zoneNumber === 3)!;

    const after = await contract.createSportSubzone({
      sportProfileId: SPORT_PROFILE_ID,
      zoneNumber: 3,
    });

    expect(subzoneIndicesOf(after, 3)).toEqual([1, 2]);
    const added = after.find(
      (zone) => zone.metricCode === 'hr' && zone.zoneNumber === 3 && zone.subzoneIndex === 2,
    );
    expect(added?.zoneName).toBe(template.zoneName);
    expect(added?.zoneColorHex).toBe(template.zoneColorHex);
    expect(added?.lowerValue).toBeNull();
  });

  it('las LETRAS son función de la posición, no un dato: se derivan en el cliente', () => {
    // Regla escrita en la propia banda del diseño y en Z6 del contrato.
    expect(contract.subzoneLabel(1, 1, 1)).toBe('Z1');
    expect(contract.subzoneLabel(1, 1, 2)).toBe('Z1A');
    expect(contract.subzoneLabel(1, 2, 2)).toBe('Z1B');
    expect(contract.subzoneLabel(4, 3, 3)).toBe('Z4C');
  });

  it('la baja de SUBZONA COMPACTA los índices restantes (1,3 → 1,2)', async () => {
    // Z3 tiene ya 2 subzonas por el test anterior; se añade una tercera.
    await contract.createSportSubzone({
      sportProfileId: SPORT_PROFILE_ID,
      zoneNumber: 3,
    });
    expect(subzoneIndicesOf(await contract.getSportZones(SPORT_PROFILE_ID), 3)).toEqual([1, 2, 3]);

    // Se borra la de EN MEDIO: sin compactar quedarían 1 y 3 → «Z3A» y «Z3C».
    const after = await contract.deleteSportSubzone({
      sportProfileId: SPORT_PROFILE_ID,
      zoneNumber: 3,
      subzoneIndex: 2,
    });
    expect(subzoneIndicesOf(after, 3)).toEqual([1, 2]);

    await contract.deleteSportSubzone({
      sportProfileId: SPORT_PROFILE_ID,
      zoneNumber: 3,
      subzoneIndex: 2,
    });
  });

  it('borrar la ÚNICA subzona de una zona se rechaza: hay que borrar la zona entera', async () => {
    await expect(
      contract.deleteSportSubzone({
        sportProfileId: SPORT_PROFILE_ID,
        zoneNumber: 3,
        subzoneIndex: 1,
      }),
    ).rejects.toMatchObject({ code: 'subzone_last' });
  });

  it('una zona inexistente da error de negocio en alta de subzona y en baja de zona', async () => {
    await expect(
      contract.createSportSubzone({
        sportProfileId: SPORT_PROFILE_ID,
        zoneNumber: 99,
      }),
    ).rejects.toMatchObject({ code: 'zone_group_not_found' });
    await expect(
      contract.deleteSportZoneGroup({
        sportProfileId: SPORT_PROFILE_ID,
        zoneNumber: 99,
      }),
    ).rejects.toMatchObject({ code: 'zone_group_not_found' });
  });
});
