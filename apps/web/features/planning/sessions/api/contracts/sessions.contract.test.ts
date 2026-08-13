// Tests de contrato — sessions (alta / detalle / listado / patch de la sesión
// prescriptiva). El backend real (R11 · TV-716) sirve estos mismos shapes; el
// fixture sessions.json es el espejo del recurso completo que devuelve GET
// training-sessions/:id. El listado son cabeceras derivadas (TrainingSessionSummary).

import { describe, expect, it } from 'vitest';

import sessionsFx from '../mocks/fixtures/sessions.json';
import {
  CreateSessionRequestSchema,
  ListSessionsResponseSchema,
  SessionStatusSchema,
  TrainingSessionSchema,
  TrainingSessionSummarySchema,
  UpdateSessionRequestSchema,
} from './sessions.contract';

// Cabecera ligera mínima válida (subset que devuelve el listado, SIN procedencia).
function makeSummary() {
  const s = sessionsFx[0]!;
  return {
    id: s.id,
    athleteId: s.athleteId,
    seasonId: s.seasonId,
    date: s.date,
    time: s.time,
    sportId: s.sportId,
    title: s.title,
    status: s.status,
    blockCount: s.blocks.length,
  };
}

/**
 * Cabecera RESUELTA: la que devuelven de verdad los dos listados. `athleteId` no está
 * —lo sustituye `scope`— y en su lugar viaja la procedencia.
 */
function makeResolvedSummary() {
  const { athleteId, ...rest } = makeSummary();
  return {
    ...rest,
    scope: { kind: 'athlete', athleteId },
    origin: { kind: 'personal' },
    overrideOf: null,
    divergedFromGroup: false,
  };
}

describe('contrato sessions · detalle (GET training-sessions/:id)', () => {
  // ─── Test 1 · golden: cada sesión del fixture parsea ───────────────────────
  it('todas las sesiones del fixture parsean contra TrainingSessionSchema', () => {
    for (const session of sessionsFx) {
      expect(() => TrainingSessionSchema.parse(session)).not.toThrow();
    }
  });

  // ─── Test 2 · strict: clave inesperada lanza ───────────────────────────────
  it('rechaza una clave inesperada en TrainingSession (strict muerde)', () => {
    const valid = TrainingSessionSchema.parse(sessionsFx[0]);
    expect(() => TrainingSessionSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });
});

describe('contrato sessions · listado (GET training-sessions)', () => {
  // ─── Test 1 · golden: array de cabeceras parsea ────────────────────────────
  it('un array de cabeceras resueltas parsea contra ListSessionsResponseSchema', () => {
    expect(() => ListSessionsResponseSchema.parse([makeResolvedSummary()])).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada en la cabecera lanza ────────────────
  it('rechaza una clave inesperada en TrainingSessionSummary (strict muerde)', () => {
    expect(() => TrainingSessionSummarySchema.parse({ ...makeSummary(), __extra: 1 })).toThrow();
  });

  // ─── Test 3 · la procedencia es OBLIGATORIA en la fila resuelta ────────────
  // Sin ella la UI no puede decir de dónde sale la sesión, y una fila sin explicar es
  // exactamente el problema que este modelo existe para resolver: que se acepte "por
  // ahora" es cómo se acaba sin ella para siempre.
  it('rechaza una cabecera sin procedencia: origin/overrideOf/divergedFromGroup no son opcionales', () => {
    const { origin: _origin, ...sinOrigen } = makeResolvedSummary();
    expect(() => ListSessionsResponseSchema.parse([sinOrigen])).toThrow();
  });

  it('rechaza el `athleteId` suelto en la fila resuelta: la propiedad la dice `scope`', () => {
    expect(() =>
      ListSessionsResponseSchema.parse([{ ...makeResolvedSummary(), athleteId: 'marti' }]),
    ).toThrow();
  });

  it('acepta una fila heredada del grupo, con su nombre y sin sobrescritura', () => {
    const { scope: _scope, ...rest } = makeResolvedSummary();
    expect(() =>
      ListSessionsResponseSchema.parse([
        {
          ...rest,
          scope: { kind: 'group', groupId: 'grp-triatlon-elite' },
          origin: {
            kind: 'group',
            groupId: 'grp-triatlon-elite',
            groupName: 'Triatlón Élite',
          },
        },
      ]),
    ).not.toThrow();
  });
});

describe('contrato sessions · estado canónico', () => {
  it('acepta los cinco estados del glosario', () => {
    for (const status of ['planned', 'assigned', 'scheduled', 'finished', 'skipped']) {
      expect(() => SessionStatusSchema.parse(status)).not.toThrow();
    }
  });

  it('rechaza `planned`: no existe en el dominio, lo introdujo la maqueta', () => {
    expect(() => SessionStatusSchema.parse('planned')).toThrow();
  });

  it('ninguna sesión del fixture declara un estado fuera del glosario', () => {
    for (const session of sessionsFx) {
      expect(() => SessionStatusSchema.parse(session.status)).not.toThrow();
    }
  });
});

describe('contrato sessions · alta (POST training-sessions)', () => {
  const validBody = {
    date: '2026-07-25',
    time: '18:30',
    seasonId: 'season-1',
    sportId: 'swimming',
  };

  it('acepta el cuerpo mínimo (date, time, seasonId, sportId)', () => {
    expect(() => CreateSessionRequestSchema.parse(validBody)).not.toThrow();
  });

  it('rechaza el alta sin seasonId: la sesión siempre pertenece a una temporada', () => {
    const { seasonId: _omitted, ...withoutSeason } = validBody;
    expect(() => CreateSessionRequestSchema.parse(withoutSeason)).toThrow();
  });

  it('rechaza date fuera de YYYY-MM-DD y time fuera de HH:mm', () => {
    expect(() => CreateSessionRequestSchema.parse({ ...validBody, date: '25-07-2026' })).toThrow();
    expect(() => CreateSessionRequestSchema.parse({ ...validBody, time: '18h30' })).toThrow();
  });

  it('rechaza `status` en el alta: toda sesión nace en draft', () => {
    expect(() => CreateSessionRequestSchema.parse({ ...validBody, status: 'scheduled' })).toThrow();
  });
});

describe('contrato sessions · update (PATCH training-sessions/:id)', () => {
  // ─── Test 3 · request parcial: válido pasa, inválido lanza ─────────────────
  it('UpdateSessionRequestSchema acepta un body parcial válido', () => {
    expect(() =>
      UpdateSessionRequestSchema.parse({
        title: 'Nuevo título',
        status: 'scheduled',
      }),
    ).not.toThrow();
  });

  it('rechaza pedir completed o assigned: no son transiciones del editor', () => {
    expect(() => UpdateSessionRequestSchema.parse({ status: 'finished' })).toThrow();
    expect(() => UpdateSessionRequestSchema.parse({ status: 'assigned' })).toThrow();
  });

  it('UpdateSessionRequestSchema acepta un body vacío (todos los campos opcionales)', () => {
    expect(() => UpdateSessionRequestSchema.parse({})).not.toThrow();
  });

  it('UpdateSessionRequestSchema rechaza date con formato no YYYY-MM-DD', () => {
    expect(() => UpdateSessionRequestSchema.parse({ date: '09-06-2026' })).toThrow();
  });

  it('UpdateSessionRequestSchema rechaza un status fuera del enum', () => {
    expect(() => UpdateSessionRequestSchema.parse({ status: 'archived' })).toThrow();
  });
});
