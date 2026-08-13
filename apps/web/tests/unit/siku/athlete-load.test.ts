// @vitest-environment node
//
// Persistencia de carga del atleta (SIKU_SPEC.md §9 — ingesta propia). Contratos:
// - saveAthleteLoad hace UPSERT con los valores del snapshot (last_session serializada)
// - getLatestAthleteLoad devuelve el AthleteLoad parseado (last_session como objeto)
// - sin pool (null) → save es no-op y getLatest devuelve null
// - last_session null se maneja en ambos sentidos
// - error de query → fail-safe (save no lanza, getLatest devuelve null)

import type { AthleteLoad } from '@tv/siku/schemas';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type AthleteLoadDb,
  getLatestAthleteLoad,
  saveAthleteLoad,
} from '../../../../siku-service/app/api/siku/_lib/athlete-load';

afterEach(() => {
  vi.restoreAllMocks();
});

/** Fake pool que captura las queries y devuelve filas prefijadas. */
function fakePool(rows: Array<Record<string, unknown>>): {
  pool: AthleteLoadDb;
  queries: Array<{ text: string; values: unknown[] }>;
} {
  const queries: Array<{ text: string; values: unknown[] }> = [];
  const pool: AthleteLoadDb = {
    async query(text: string, values: unknown[] = []) {
      queries.push({ text, values });
      return { rows, rowCount: rows.length };
    },
  };
  return { pool, queries };
}

const LOAD: AthleteLoad = {
  tsb: -13,
  ctl: 62,
  atl: 75,
  ramp_rate: 4.2,
  sessions_7d: 5,
  tss_7d: 420,
  last_session: {
    date: '2026-07-04',
    sport: 'swimming',
    tss: 80,
    duration_min: 60,
  },
};

describe('saveAthleteLoad — UPSERT del snapshot', () => {
  it('hace UPSERT con los valores correctos y serializa last_session', async () => {
    const { pool, queries } = fakePool([]);
    await saveAthleteLoad('user-1', '2026-07-05', LOAD, pool);

    expect(queries).toHaveLength(1);
    const { text, values } = queries[0] as { text: string; values: unknown[] };
    expect(text).toContain('INSERT INTO athlete_load');
    expect(text).toContain('ON CONFLICT (user_id, day) DO UPDATE');
    expect(values).toEqual([
      'user-1',
      '2026-07-05',
      -13,
      62,
      75,
      4.2,
      5,
      420,
      JSON.stringify(LOAD.last_session),
    ]);
  });

  it('last_session null se pasa como null (no como "null" string)', async () => {
    const { pool, queries } = fakePool([]);
    await saveAthleteLoad('user-1', '2026-07-05', { ...LOAD, last_session: null }, pool);
    const { values } = queries[0] as { values: unknown[] };
    expect(values[8]).toBeNull();
  });

  it('sin pool (null) → no-op, no lanza', async () => {
    await expect(saveAthleteLoad('user-1', '2026-07-05', LOAD, null)).resolves.toBeUndefined();
  });

  it('error de query → se ignora (la ingesta nunca rompe la respuesta)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const pool: AthleteLoadDb = {
      async query() {
        throw new Error('conexión perdida');
      },
    };
    await expect(saveAthleteLoad('user-1', '2026-07-05', LOAD, pool)).resolves.toBeUndefined();
  });
});

describe('getLatestAthleteLoad — lectura de la carga más reciente', () => {
  it('devuelve el AthleteLoad parseado, con last_session como objeto', async () => {
    const { pool, queries } = fakePool([
      {
        tsb: -13,
        ctl: 62,
        atl: 75,
        ramp_rate: 4.2,
        sessions_7d: 5,
        tss_7d: 420,
        last_session: {
          date: '2026-07-04',
          sport: 'swimming',
          tss: 80,
          duration_min: 60,
        },
      },
    ]);
    const result = await getLatestAthleteLoad('user-1', pool);

    expect(result).toEqual(LOAD);
    const { text } = queries[0] as { text: string };
    expect(text).toContain('ORDER BY day DESC');
    expect(text).toContain('LIMIT 1');
  });

  it('parsea last_session cuando viene como string JSON (según driver)', async () => {
    const { pool } = fakePool([
      {
        tsb: -13,
        ctl: 62,
        atl: 75,
        ramp_rate: 4.2,
        sessions_7d: 5,
        tss_7d: 420,
        last_session: JSON.stringify(LOAD.last_session),
      },
    ]);
    const result = await getLatestAthleteLoad('user-1', pool);
    expect(result?.last_session).toEqual(LOAD.last_session);
  });

  it('last_session null se maneja', async () => {
    const { pool } = fakePool([
      {
        tsb: -13,
        ctl: 62,
        atl: 75,
        ramp_rate: 4.2,
        sessions_7d: 5,
        tss_7d: 420,
        last_session: null,
      },
    ]);
    const result = await getLatestAthleteLoad('user-1', pool);
    expect(result?.last_session).toBeNull();
  });

  it('sin pool (null) → null', async () => {
    expect(await getLatestAthleteLoad('user-1', null)).toBeNull();
  });

  it('sin filas → null', async () => {
    const { pool } = fakePool([]);
    expect(await getLatestAthleteLoad('user-1', pool)).toBeNull();
  });

  it('error de query → null (fail-safe, se razona sin datos)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const pool: AthleteLoadDb = {
      async query() {
        throw new Error('conexión perdida');
      },
    };
    expect(await getLatestAthleteLoad('user-1', pool)).toBeNull();
  });
});
