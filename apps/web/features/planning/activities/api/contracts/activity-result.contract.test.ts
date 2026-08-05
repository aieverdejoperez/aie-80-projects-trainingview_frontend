// Tests de contrato — resultado de actividad (R12 / TV-863).
// POST /activities/{activityId}/result → 201 ActivityResultView · DELETE → 204.
// Regla central: los opcionales del DTO se OMITEN, nunca llegan como null; un null
// serializado es bug del backend y debe tumbar el parse (.strict() + .optional()).

import { describe, expect, it } from 'vitest';

import {
  ActivityResultViewSchema,
  RecordActivityResultRequestSchema,
} from './activity-result.contract';

const UUID = '9c8b7a6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d';

// ActivityResultView mínima (CA-R12-001: cuerpo vacío → sin métricas en el eco).
function makeMinimalView() {
  return {
    activityId: UUID,
    recordedAtUtc: '2026-07-26T07:30:00Z',
    status: 'completed',
  };
}

// ActivityResultView con todas las métricas presentes.
function makeFullView() {
  return {
    ...makeMinimalView(),
    rpe: 7,
    durationMin: 55,
    distanceM: 10000,
    notes: 'Tirada larga, sensaciones buenas.',
  };
}

describe('contrato activity-result · request (POST activities/{activityId}/result)', () => {
  // ─── Golden: cuerpo vacío es válido y significa "la hice" ──────────────────
  it('acepta un cuerpo vacío', () => {
    expect(() => RecordActivityResultRequestSchema.parse({})).not.toThrow();
  });

  it('acepta un cuerpo con las cuatro métricas válidas', () => {
    expect(() =>
      RecordActivityResultRequestSchema.parse({
        rpe: 10,
        durationMin: 1,
        distanceM: 0,
        notes: 'x'.repeat(2000),
      }),
    ).not.toThrow();
  });

  // ─── Rangos (validation_failed en backend) ─────────────────────────────────
  it('rechaza rpe fuera de 1-10', () => {
    expect(() => RecordActivityResultRequestSchema.parse({ rpe: 0 })).toThrow();
    expect(() => RecordActivityResultRequestSchema.parse({ rpe: 11 })).toThrow();
  });

  it('rechaza durationMin no positivo', () => {
    expect(() => RecordActivityResultRequestSchema.parse({ durationMin: 0 })).toThrow();
  });

  it('rechaza distanceM negativo', () => {
    expect(() => RecordActivityResultRequestSchema.parse({ distanceM: -1 })).toThrow();
  });

  it('rechaza notes por encima de 2000 caracteres', () => {
    expect(() => RecordActivityResultRequestSchema.parse({ notes: 'x'.repeat(2001) })).toThrow();
  });

  it('rechaza métricas no enteras', () => {
    expect(() => RecordActivityResultRequestSchema.parse({ rpe: 7.5 })).toThrow();
    expect(() => RecordActivityResultRequestSchema.parse({ distanceM: 10000.5 })).toThrow();
  });
});

describe('contrato activity-result · view (respuesta 201)', () => {
  // ─── Golden ────────────────────────────────────────────────────────────────
  it('una vista mínima (sin métricas) parsea', () => {
    expect(() => ActivityResultViewSchema.parse(makeMinimalView())).not.toThrow();
  });

  it('una vista con todas las métricas parsea', () => {
    expect(() => ActivityResultViewSchema.parse(makeFullView())).not.toThrow();
  });

  // ─── Strict ────────────────────────────────────────────────────────────────
  it('rechaza una clave inesperada (strict muerde)', () => {
    expect(() => ActivityResultViewSchema.parse({ ...makeFullView(), __extra: 1 })).toThrow();
  });

  // ─── Opcionales OMITIDOS, jamás null (trampa R11) ──────────────────────────
  it('rechaza opcionales serializados como null: deben omitirse', () => {
    expect(() => ActivityResultViewSchema.parse({ ...makeMinimalView(), rpe: null })).toThrow();
    expect(() => ActivityResultViewSchema.parse({ ...makeMinimalView(), notes: null })).toThrow();
    expect(() =>
      ActivityResultViewSchema.parse({
        ...makeMinimalView(),
        durationMin: null,
      }),
    ).toThrow();
    expect(() =>
      ActivityResultViewSchema.parse({ ...makeMinimalView(), distanceM: null }),
    ).toThrow();
  });

  // ─── status es el eco de la derivación: siempre completed ──────────────────
  it('rechaza un status distinto de completed', () => {
    expect(() =>
      ActivityResultViewSchema.parse({
        ...makeMinimalView(),
        status: 'planned',
      }),
    ).toThrow();
  });

  it('rechaza un activityId que no sea uuid', () => {
    expect(() =>
      ActivityResultViewSchema.parse({
        ...makeMinimalView(),
        activityId: 'sess_abc',
      }),
    ).toThrow();
  });
});
