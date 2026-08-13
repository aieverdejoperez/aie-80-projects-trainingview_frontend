// @vitest-environment node
//
// Caché SEMÁNTICA (SIKU_SELF_IMPROVEMENT_STRATEGY.md, palanca #1): segundo intento por
// similitud de embeddings TRAS el miss del hash exacto, gated por SIKU_SEMANTIC_CACHE.
// pg + embed mockeados (findServablePattern acepta ambos inyectados). Guardas:
// (1) gate off → cero embeddings, comportamiento actual intacto;
// (2) hit por encima del umbral sirve y re-valida (matchKind 'semantic');
// (3) por debajo del umbral → LLM;
// (4) sin candidato compatible (filtro duro sport/bucket lo excluye) → LLM;
// (5) blocks que fallan el validador VIGENTE no se sirven aunque el coseno sea alto;
// (6) embed null (sin key / fail-open) → LLM, sin lanzar la query semántica.

import { contextBucket } from '@tv/siku/learning';
import type { SessionBlock, SikuContext } from '@tv/siku/schemas';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type FindServablePatternArgs,
  type PatternDb,
  computeKbVersion,
  findServablePattern,
} from '../../../../siku-service/app/api/siku/_lib/pattern-cache';

const context: SikuContext = {
  surface: 'session_generator',
  userId: 'u1',
  sport: 'swimming',
  currentRoute: '/es/planning',
  currentLoadMetrics: { ctl: 50, atl: 40, tsb: -10 }, // → bucket 'fatigado|poolna'
};
const BUCKET = contextBucket(context);
const SYSTEM = 'system-prompt-semantic-test';
const KB = computeKbVersion(SYSTEM);

/** Pasa validateSessionBlocks con 0 errors / 0 warnings. */
const GREEN_BLOCKS: SessionBlock[] = [
  {
    id: 'b1',
    kind: 'warmup',
    label: 'Calentamiento',
    nodes: [{ id: 'n1', level: 1, kind: 'exercise', volume: '200m', zone: 'Z1' }],
  },
  {
    id: 'b2',
    kind: 'mainset',
    label: 'Serie principal',
    nodes: [
      {
        id: 'n2',
        level: 1,
        kind: 'exercise',
        multiplier: '8x',
        volume: '50m',
        zone: 'Z3',
      },
    ],
  },
];

/** Error del validador (PB × Mariposa — regla 1): schema-válido pero validator-red. */
const RED_BLOCKS: SessionBlock[] = [
  {
    id: 'b1',
    kind: 'mainset',
    label: 'Serie',
    nodes: [
      {
        id: 'n1',
        level: 1,
        kind: 'exercise',
        volume: '50m',
        style: 'Mariposa',
        material: ['PB'],
      },
    ],
  },
];

const args: FindServablePatternArgs = {
  surface: 'session_generator',
  messages: [{ role: 'user', content: 'ponme 400 variados de crol' }],
  context,
  systemPrompt: SYSTEM,
};

/** Fake pg: el hash exacto SIEMPRE falla; la query semántica devuelve `semanticRow` (o nada). */
function fakePool(semanticRow: Record<string, unknown> | null) {
  const calls: Array<{ text: string; params: unknown[] }> = [];
  const pool: PatternDb & { calls: typeof calls } = {
    calls,
    async query(queryText: string, values: unknown[] = []) {
      const text = queryText.replace(/\s+/g, ' ').trim();
      calls.push({ text, params: values });
      if (text.includes("pattern_key = $1 AND status = 'active'")) return { rows: [], rowCount: 0 };
      if (text.includes('embedding <=> $1::vector')) {
        const rows = semanticRow ? [semanticRow] : [];
        return { rows, rowCount: rows.length };
      }
      return { rows: [], rowCount: 0 };
    },
  };
  return pool;
}

/** Fila candidata semántica: distance = 1 - similitud coseno. */
function semRow(blocks: SessionBlock[], distance: number): Record<string, unknown> {
  return {
    pattern_key: 'sem-pk',
    sport: 'swimming',
    blocks,
    notation_preview: 'preview',
    kb_version: KB,
    distance,
  };
}

const okEmbed = () => vi.fn(async (): Promise<number[]> => new Array(1536).fill(0.1));

// Env por test vía vi.stubEnv (evita el operador delete y la coerción a "undefined").
afterEach(() => {
  vi.unstubAllEnvs();
});

describe('caché semántica — gating', () => {
  it('OFF (default): tras el miss exacto NO llama a embed ni lanza la query semántica', async () => {
    const embed = okEmbed();
    const pool = fakePool(semRow(GREEN_BLOCKS, 0.01));
    const res = await findServablePattern(args, pool, embed);
    expect(res).toBeNull();
    expect(embed).not.toHaveBeenCalled();
    expect(pool.calls.some((c) => c.text.includes('embedding <=>'))).toBe(false);
  });
});

describe('caché semántica — lookup (ON)', () => {
  it('por encima del umbral: sirve con matchKind semantic + filtros duros en la query', async () => {
    vi.stubEnv('SIKU_SEMANTIC_CACHE', 'on');
    const embed = okEmbed();
    const pool = fakePool(semRow(GREEN_BLOCKS, 0.03)); // similitud 0.97 ≥ 0.92
    const res = await findServablePattern(args, pool, embed);

    expect(embed).toHaveBeenCalledOnce();
    expect(res?.matchKind).toBe('semantic');
    expect(res?.patternKey).toBe('sem-pk');
    expect(res?.blocks).toEqual(GREEN_BLOCKS);

    const sem = pool.calls.find((c) => c.text.includes('embedding <=>'));
    expect(sem?.params).toContain('swimming'); // filtro duro sport
    expect(sem?.params).toContain(BUCKET); // filtro duro context_bucket (incluye banda TSB)
    expect(sem?.params).toContain(KB); // solo conocimiento vigente
  });

  it('por debajo del umbral → null (camino LLM)', async () => {
    vi.stubEnv('SIKU_SEMANTIC_CACHE', 'on');
    const pool = fakePool(semRow(GREEN_BLOCKS, 0.2)); // similitud 0.8 < 0.92
    expect(await findServablePattern(args, pool, okEmbed())).toBeNull();
  });

  it('sin candidato compatible (filtro duro lo excluye) → null', async () => {
    vi.stubEnv('SIKU_SEMANTIC_CACHE', 'on');
    const embed = okEmbed();
    const pool = fakePool(null);
    expect(await findServablePattern(args, pool, embed)).toBeNull();
    expect(embed).toHaveBeenCalledOnce();
  });

  it('blocks que fallan el validador vigente NO se sirven aunque el coseno sea alto', async () => {
    vi.stubEnv('SIKU_SEMANTIC_CACHE', 'on');
    const pool = fakePool(semRow(RED_BLOCKS, 0.001)); // similitud ~0.999 pero validator-red
    expect(await findServablePattern(args, pool, okEmbed())).toBeNull();
  });

  it('embed null (sin key / error) → fail-open al LLM, sin lanzar la query semántica', async () => {
    vi.stubEnv('SIKU_SEMANTIC_CACHE', 'on');
    const embed = vi.fn(async (): Promise<number[] | null> => null);
    const pool = fakePool(semRow(GREEN_BLOCKS, 0.001));
    expect(await findServablePattern(args, pool, embed)).toBeNull();
    expect(embed).toHaveBeenCalledOnce();
    expect(pool.calls.some((c) => c.text.includes('embedding <=>'))).toBe(false);
  });
});
