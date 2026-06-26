// Tests de contrato — sessions (detalle / listado / patch de una sesión de entreno).
// FRONTEND-FIRST (TV-699): no hay endpoints backend; el fixture sessions.json ES
// la spec. Cada entrada del fixture es un TrainingSession completo (lo sirve GET
// training-sessions/:id). El listado son cabeceras derivadas (TrainingSessionSummary).

import { describe, expect, it } from 'vitest';

import sessionsFx from '../mocks/fixtures/sessions.json';
import {
  ListSessionsResponseSchema,
  TrainingSessionSchema,
  TrainingSessionSummarySchema,
  UpdateSessionRequestSchema,
} from './sessions.contract';

// Cabecera ligera mínima válida (subset que devuelve el listado).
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
  it('un array de cabeceras válidas parsea contra ListSessionsResponseSchema', () => {
    expect(() => ListSessionsResponseSchema.parse([makeSummary()])).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada en la cabecera lanza ────────────────
  it('rechaza una clave inesperada en TrainingSessionSummary (strict muerde)', () => {
    expect(() => TrainingSessionSummarySchema.parse({ ...makeSummary(), __extra: 1 })).toThrow();
  });
});

describe('contrato sessions · update (PATCH training-sessions/:id)', () => {
  // ─── Test 3 · request parcial: válido pasa, inválido lanza ─────────────────
  it('UpdateSessionRequestSchema acepta un body parcial válido', () => {
    expect(() =>
      UpdateSessionRequestSchema.parse({
        title: 'Nuevo título',
        status: 'planned',
      }),
    ).not.toThrow();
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
