// @vitest-environment node
//
// F4 — Memoria por atleta (SIKU_LEARNING_SPEC.md §4), con pg MOCKEADO (las funciones
// de apps/siku-service/_lib/athlete-memory.ts aceptan el pool inyectado):
//
// 1. Shape Zod estricto (§4.1): sin campos extra, facts acotados, restrictions solo
//    declaradas (literal true).
// 2. Bloque de prompt (§4.2): umbral seen>=3, restricciones siempre, presupuesto
//    <=300 tokens con truncado por prioridad, null si nada cualifica.
// 3. Extractor determinista: facts solo de campos estructurados del edit_diff,
//    dedupe por evento, nunca restrictions.
// 4. GATE DPIA (SIKU_ATHLETE_MEMORY_ENABLED, default OFF): apagado = no-op TOTAL de
//    aprendizaje e inyección; GET (read) y DELETE funcionan igualmente (RGPD).
// 5. DELETE borra la fila entera; consentimiento obligatorio para escribir.

import {
  MEMORY_BLOCK_HEADER,
  MEMORY_BLOCK_MAX_TOKENS,
  MEMORY_MIN_SEEN,
  buildMemoryBlock,
  estimateTokenCount,
} from '@tv/siku/prompt';
import type { AthleteMemoryFacts, FeedbackEvent } from '@tv/siku/schemas';
import { AthleteMemoryFactsSchema, emptyAthleteMemoryFacts } from '@tv/siku/schemas';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  type MemoryDb,
  deleteAthleteMemory,
  extractFactCandidates,
  isAthleteMemoryEnabled,
  learnFromFeedback,
  loadMemoryBlockForPrompt,
  mergeFactCandidates,
  readAthleteMemory,
} from '../../../../siku-service/app/api/siku/_lib/athlete-memory';

// ─── Helpers ────────────────────────────────────────────────────────────────

const NOW = new Date('2026-07-03T12:00:00.000Z');
const NOW_ISO = NOW.toISOString();

type Row = Record<string, unknown>;
type RouteRows = Row[] | ((params: unknown[]) => Row[]);

/** Fake de pg.Pool: enruta por substring del SQL aplanado y registra cada llamada. */
function fakePool(routes: Array<[string, RouteRows]> = []) {
  const calls: Array<{ text: string; params: unknown[] }> = [];
  const pool: MemoryDb & { calls: typeof calls } = {
    calls,
    async query(queryText: string, values: unknown[] = []) {
      const text = queryText.replace(/\s+/g, ' ').trim();
      calls.push({ text, params: values });
      const route = routes.find(([match]) => text.includes(match));
      const rows = route ? (typeof route[1] === 'function' ? route[1](values) : route[1]) : [];
      return { rows, rowCount: rows.length };
    },
  };
  return pool;
}

function factsWith(overrides: Partial<AthleteMemoryFacts> = {}): AthleteMemoryFacts {
  return { ...emptyAthleteMemoryFacts(), ...overrides };
}

/** Evento accepted_with_edits con un diff que quita 'PB' del material y baja Z4→Z3. */
function editEvent(): FeedbackEvent {
  return {
    turn_id: '6b8f4b9e-1111-4222-8333-444455556666',
    surface: 'session_generator',
    kind: 'accepted_with_edits',
    client_ts: NOW_ISO,
    edit_diff: [
      {
        node_id: 'n1',
        action: 'modified',
        before: {
          id: 'n1',
          level: 1,
          kind: 'exercise',
          material: ['PB'],
          zone: 'Z4',
        },
        after: {
          id: 'n1',
          level: 1,
          kind: 'exercise',
          material: [],
          zone: 'Z3',
        },
        description: 'material: ["PB"] → [], zone: "Z4" → "Z3"',
      },
    ],
  };
}

const originalGate = process.env.SIKU_ATHLETE_MEMORY_ENABLED;

function setGate(value: string | undefined): void {
  if (value === undefined) Reflect.deleteProperty(process.env, 'SIKU_ATHLETE_MEMORY_ENABLED');
  else process.env.SIKU_ATHLETE_MEMORY_ENABLED = value;
}

beforeEach(() => setGate(undefined));
afterEach(() => setGate(originalGate));

// ─── 1. Shape estricto (§4.1) ───────────────────────────────────────────────

describe('AthleteMemoryFactsSchema — shape estricto, sin texto libre sin acotar', () => {
  it('acepta el shape canónico completo', () => {
    const facts = factsWith({
      preferences: [{ fact: 'Prefiere aletas', confidence: 1, seen: 5, last_seen: NOW_ISO }],
      equipment: [{ fact: 'no usa: PB', seen: 4, last_seen: NOW_ISO }],
      load_response: [
        {
          fact: 'suele rebajar la intensidad propuesta',
          seen: 3,
          last_seen: NOW_ISO,
        },
      ],
      restrictions: [
        {
          fact: 'molestia en hombro derecho',
          declared_by_user: true,
          declared_at: NOW_ISO,
        },
      ],
    });
    expect(AthleteMemoryFactsSchema.safeParse(facts).success).toBe(true);
  });

  it('rechaza campos extra (strict), facts desbordados y restrictions no declaradas', () => {
    const extraKey = { ...factsWith(), notes: 'texto libre' };
    expect(AthleteMemoryFactsSchema.safeParse(extraKey).success).toBe(false);

    const overlong = factsWith({
      equipment: [{ fact: 'x'.repeat(61), seen: 3, last_seen: NOW_ISO }],
    });
    expect(AthleteMemoryFactsSchema.safeParse(overlong).success).toBe(false);

    const inferred = factsWith({
      restrictions: [
        {
          fact: 'hombro',
          declared_by_user: false,
          declared_at: NOW_ISO,
        } as never,
      ],
    });
    expect(AthleteMemoryFactsSchema.safeParse(inferred).success).toBe(false);
  });
});

// ─── 2. Bloque de prompt (§4.2) ─────────────────────────────────────────────

describe('buildMemoryBlock — umbral seen>=3, prioridad y presupuesto <=300 tokens', () => {
  it('excluye facts con seen < 3 e incluye los que llegan al umbral', () => {
    expect(MEMORY_MIN_SEEN).toBe(3);
    const block = buildMemoryBlock(
      factsWith({
        preferences: [
          {
            fact: 'Prefiere aletas',
            confidence: 1,
            seen: 5,
            last_seen: NOW_ISO,
          },
          {
            fact: 'prefiere incluir material: palas',
            confidence: 0.4,
            seen: 2,
            last_seen: NOW_ISO,
          },
        ],
        equipment: [
          { fact: 'no usa: PB', seen: 3, last_seen: NOW_ISO },
          { fact: 'no usa: snorkel', seen: 1, last_seen: NOW_ISO },
        ],
      }),
      NOW,
    );
    expect(block).toContain(MEMORY_BLOCK_HEADER);
    expect(block).toContain('Prefiere aletas (visto 5 veces)');
    expect(block).toContain('no usa: PB');
    expect(block).not.toContain('palas'); // seen 2 < 3
    expect(block).not.toContain('snorkel'); // seen 1 < 3
  });

  it('las restricciones declaradas entran SIEMPRE (sin umbral) y devuelve null sin facts', () => {
    const onlyRestriction = buildMemoryBlock(
      factsWith({
        restrictions: [
          {
            fact: 'molestia en hombro derecho',
            declared_by_user: true,
            declared_at: NOW_ISO,
          },
        ],
      }),
      NOW,
    );
    expect(onlyRestriction).toContain('molestia en hombro derecho');
    expect(onlyRestriction).toContain('2026-07-03'); // fecha visible, formato §4.2

    expect(buildMemoryBlock(emptyAthleteMemoryFacts(), NOW)).toBeNull();
    // Todo por debajo del umbral → null (el prompt no cambia ni un byte).
    expect(
      buildMemoryBlock(
        factsWith({
          preferences: [{ fact: 'aletas', confidence: 0.4, seen: 2, last_seen: NOW_ISO }],
        }),
        NOW,
      ),
    ).toBeNull();
  });

  it('trunca por prioridad sin superar los 300 tokens: restricciones sobreviven, la cola cae', () => {
    const manyPreferences = Array.from({ length: 15 }, (_, i) => ({
      fact: `prefiere la variante ${i} de series largas con material combinado y descansos cortos progresivos`,
      confidence: 1,
      seen: 10,
      last_seen: NOW_ISO,
    }));
    const facts = factsWith({
      restrictions: [
        {
          fact: 'molestia en hombro derecho',
          declared_by_user: true,
          declared_at: NOW_ISO,
        },
      ],
      preferences: manyPreferences,
      load_response: [
        {
          fact: 'suele recortar el volumen propuesto',
          seen: 9,
          last_seen: NOW_ISO,
        },
      ],
    });

    const block = buildMemoryBlock(facts, NOW);
    expect(block).not.toBeNull();
    expect(estimateTokenCount(block as string)).toBeLessThanOrEqual(MEMORY_BLOCK_MAX_TOKENS);
    // Prioridad 1 (seguridad) intacta…
    expect(block).toContain('molestia en hombro derecho');
    // …y la categoría de menor prioridad (load_response, al final) fue truncada.
    expect(block).not.toContain('suele recortar el volumen propuesto');
  });

  it('ordena preferencias por confidence·recencia antes de truncar', () => {
    const facts = factsWith({
      preferences: [
        {
          fact: 'vieja y dudosa',
          confidence: 0.4,
          seen: 3,
          last_seen: '2025-09-01T00:00:00.000Z',
        },
        {
          fact: 'reciente y firme',
          confidence: 1,
          seen: 8,
          last_seen: NOW_ISO,
        },
      ],
    });
    const block = buildMemoryBlock(facts, NOW) as string;
    expect(block.indexOf('reciente y firme')).toBeLessThan(block.indexOf('vieja y dudosa'));
  });
});

// ─── 3. Extractor determinista ──────────────────────────────────────────────

describe('extractFactCandidates — solo campos estructurados, dedupe, nunca restrictions', () => {
  it('deriva material quitado y bajada de zona de un accepted_with_edits', () => {
    const candidates = extractFactCandidates(editEvent());
    expect(candidates).toContainEqual({
      category: 'equipment',
      fact: 'no usa: PB',
    });
    expect(candidates).toContainEqual({
      category: 'load_response',
      fact: 'suele rebajar la intensidad propuesta',
    });
    // Jamás una restricción inferida (§4.1).
    expect(candidates.every((c) => c.category !== ('restrictions' as never))).toBe(true);
  });

  it('deduplica dentro del mismo evento (3 nodos editados = seen+1, no +3)', () => {
    const event = editEvent();
    const diff = (event.edit_diff as NonNullable<typeof event.edit_diff>)[0];
    event.edit_diff = [
      diff,
      { ...diff, node_id: 'n2' },
      { ...diff, node_id: 'n3' },
    ] as typeof event.edit_diff;
    const candidates = extractFactCandidates(event);
    expect(candidates.filter((c) => c.fact === 'no usa: PB')).toHaveLength(1);
  });

  it('otros kinds no producen candidatos (señal ambigua = nada)', () => {
    for (const kind of ['accepted', 'rejected', 'regenerated'] as const) {
      expect(
        extractFactCandidates({
          turn_id: '6b8f4b9e-1111-4222-8333-444455556666',
          surface: 'session_generator',
          kind,
          client_ts: NOW_ISO,
        }),
      ).toEqual([]);
    }
  });
});

// ─── 4. GATE DPIA — apagado = no-op total ───────────────────────────────────

describe('gate SIKU_ATHLETE_MEMORY_ENABLED (D5) — default OFF', () => {
  it('default y valores != "true" → gate apagado', () => {
    expect(isAthleteMemoryEnabled()).toBe(false);
    setGate('1');
    expect(isAthleteMemoryEnabled()).toBe(false);
    setGate('true');
    expect(isAthleteMemoryEnabled()).toBe(true);
  });

  it('apagado: learnFromFeedback es no-op TOTAL (ni una query a BD)', async () => {
    const pool = fakePool();
    await learnFromFeedback('user-1', editEvent(), pool, NOW);
    expect(pool.calls).toHaveLength(0);
  });

  it('apagado: loadMemoryBlockForPrompt devuelve null aunque haya facts almacenados', async () => {
    const pool = fakePool([
      [
        'SELECT facts, consent_at',
        [
          {
            facts: factsWith({
              equipment: [{ fact: 'no usa: PB', seen: 5, last_seen: NOW_ISO }],
            }),
            consent_at: NOW_ISO,
          },
        ],
      ],
    ]);
    expect(await loadMemoryBlockForPrompt('user-1', pool, NOW)).toBeNull();
    expect(pool.calls).toHaveLength(0); // ni siquiera consulta
  });

  it('apagado: GET (read) sigue devolviendo lo almacenado — derecho RGPD de acceso', async () => {
    const stored = factsWith({
      equipment: [{ fact: 'no usa: PB', seen: 4, last_seen: NOW_ISO }],
    });
    const pool = fakePool([
      [
        'SELECT facts, consent_at, updated_at',
        [{ facts: stored, consent_at: NOW, updated_at: NOW }],
      ],
    ]);
    const memory = await readAthleteMemory('user-1', pool);
    expect(memory.facts.equipment[0]?.fact).toBe('no usa: PB');
    expect(memory.consentAt).toBe(NOW_ISO);
  });

  it('apagado: DELETE sigue borrando — derecho RGPD de supresión', async () => {
    const pool = fakePool();
    await deleteAthleteMemory('user-1', pool);
    const deletes = pool.calls.filter((c) => c.text.startsWith('DELETE FROM athlete_memory'));
    expect(deletes).toHaveLength(1);
    expect(deletes[0]?.params).toEqual(['user-1']);
  });

  it('sin BD (pool null): read devuelve memoria vacía y delete resuelve sin lanzar', async () => {
    const memory = await readAthleteMemory('user-1', null);
    expect(memory).toEqual({
      facts: emptyAthleteMemoryFacts(),
      consentAt: null,
      updatedAt: null,
    });
    await expect(deleteAthleteMemory('user-1', null)).resolves.toBeUndefined();
    await expect(learnFromFeedback('user-1', editEvent(), null, NOW)).resolves.toBeUndefined();
    expect(await loadMemoryBlockForPrompt('user-1', null, NOW)).toBeNull();
  });
});

// ─── 5. Aprendizaje con gate encendido ──────────────────────────────────────

describe('learnFromFeedback — gate encendido', () => {
  beforeEach(() => setGate('true'));

  it('sin fila de consentimiento NO escribe nada (§4.3)', async () => {
    const pool = fakePool([['SELECT facts, consent_at', []]]);
    await learnFromFeedback('user-1', editEvent(), pool, NOW);
    expect(pool.calls.filter((c) => c.text.startsWith('UPDATE athlete_memory'))).toHaveLength(0);
  });

  it('con consent_at NULL tampoco escribe (defensa en profundidad)', async () => {
    const pool = fakePool([
      ['SELECT facts, consent_at', [{ facts: factsWith(), consent_at: null }]],
    ]);
    await learnFromFeedback('user-1', editEvent(), pool, NOW);
    expect(pool.calls.filter((c) => c.text.startsWith('UPDATE athlete_memory'))).toHaveLength(0);
  });

  it('3 ediciones quitando PB → seen llega a 3 y el fact ENTRA al bloque del prompt (e2e §8 F4)', async () => {
    // Estado compartido entre llamadas: el UPDATE alimenta el siguiente SELECT.
    let stored: AthleteMemoryFacts = emptyAthleteMemoryFacts();
    const pool = fakePool([
      ['SELECT facts, consent_at', () => [{ facts: stored, consent_at: NOW_ISO }]],
      [
        'UPDATE athlete_memory',
        (params) => {
          stored = JSON.parse(String(params[1]));
          return [];
        },
      ],
    ]);

    // Ediciones 1 y 2: el fact existe pero NO cualifica todavía.
    await learnFromFeedback('user-1', editEvent(), pool, NOW);
    await learnFromFeedback('user-1', editEvent(), pool, NOW);
    expect(stored.equipment[0]).toMatchObject({ fact: 'no usa: PB', seen: 2 });
    expect(await loadMemoryBlockForPrompt('user-1', pool, NOW)).toBeNull();

    // Edición 3: umbral alcanzado → el bloque existe y contiene el fact.
    await learnFromFeedback('user-1', editEvent(), pool, NOW);
    expect(stored.equipment[0]).toMatchObject({ fact: 'no usa: PB', seen: 3 });
    const block = await loadMemoryBlockForPrompt('user-1', pool, NOW);
    expect(block).toContain(MEMORY_BLOCK_HEADER);
    expect(block).toContain('no usa: PB');
    expect(estimateTokenCount(block as string)).toBeLessThanOrEqual(MEMORY_BLOCK_MAX_TOKENS);
  });

  it('eventos sin candidatos (accepted) no tocan la BD', async () => {
    const pool = fakePool();
    await learnFromFeedback(
      'user-1',
      {
        turn_id: '6b8f4b9e-1111-4222-8333-444455556666',
        surface: 'session_generator',
        kind: 'accepted',
        client_ts: NOW_ISO,
      },
      pool,
      NOW,
    );
    expect(pool.calls).toHaveLength(0);
  });

  it('loadMemoryBlockForPrompt exige consent_at aunque haya facts', async () => {
    const pool = fakePool([
      [
        'SELECT facts, consent_at',
        [
          {
            facts: factsWith({
              equipment: [{ fact: 'no usa: PB', seen: 5, last_seen: NOW_ISO }],
            }),
            consent_at: null,
          },
        ],
      ],
    ]);
    expect(await loadMemoryBlockForPrompt('user-1', pool, NOW)).toBeNull();
  });
});

// ─── 6. Merge: retención 12 meses y topes por categoría ─────────────────────

describe('mergeFactCandidates — retención §4.3 y topes §4.1', () => {
  it('purga facts sin refuerzo en 12 meses y conserva las restricciones declaradas', () => {
    const stale = new Date(NOW.getTime() - 400 * 86_400_000).toISOString();
    const merged = mergeFactCandidates(
      factsWith({
        equipment: [{ fact: 'no usa: snorkel', seen: 5, last_seen: stale }],
        restrictions: [
          {
            fact: 'molestia en hombro derecho',
            declared_by_user: true,
            declared_at: stale,
          },
        ],
      }),
      [],
      NOW,
    );
    expect(merged.equipment).toHaveLength(0);
    expect(merged.restrictions).toHaveLength(1);
  });

  it('respeta el tope por categoría cayendo la entrada con menos señal', () => {
    const existing = factsWith({
      load_response: Array.from({ length: 10 }, (_, i) => ({
        fact: `patrón de carga ${i}`,
        seen: i + 2, // 2..11 — todos con más señal que un alta nueva (seen 1)
        last_seen: NOW_ISO,
      })),
    });
    const merged = mergeFactCandidates(
      existing,
      [
        {
          category: 'load_response',
          fact: 'suele rebajar la intensidad propuesta',
        },
      ],
      NOW,
    );
    expect(merged.load_response).toHaveLength(10); // tope del schema, nunca 11
    expect(AthleteMemoryFactsSchema.safeParse(merged).success).toBe(true);
    // El alta nueva (seen 1) es la señal más débil: es la que cae, no las consolidadas.
    expect(merged.load_response.map((l) => l.fact)).not.toContain(
      'suele rebajar la intensidad propuesta',
    );
    expect(merged.load_response.map((l) => l.fact)).toContain('patrón de carga 0');
  });
});
