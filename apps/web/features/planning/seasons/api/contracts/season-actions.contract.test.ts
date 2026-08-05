// Tests de contrato — season-actions (delete / duplicate / status).
// Sin red, sin MSW: validamos las shapes request/response de las acciones de
// TEMPORADA contra sus schemas Zod. El fixture de lista ES la spec de la
// respuesta de duplicate (Season completo) y de setSeasonStatus.

import { describe, expect, it } from 'vitest';

import seasonListFx from '../mocks/fixtures/season-list.json';
import {
  DeleteSeasonResponseSchema,
  DuplicateSeasonResponseSchema,
  SetSeasonStatusRequestSchema,
  SetSeasonStatusResponseSchema,
  UpdateSeasonRequestSchema,
} from './season-actions.contract';

const seasonFx = seasonListFx.seasons[0]!;

describe('contrato season-actions', () => {
  // ─── DELETE season/:id ─────────────────────────────────────────────────────
  it('DeleteSeasonResponseSchema acepta { ok: true }', () => {
    expect(() => DeleteSeasonResponseSchema.parse({ ok: true })).not.toThrow();
  });

  it('DeleteSeasonResponseSchema rechaza { ok: false } y claves extra (strict)', () => {
    expect(() => DeleteSeasonResponseSchema.parse({ ok: false })).toThrow();
    expect(() => DeleteSeasonResponseSchema.parse({ ok: true, extra: 1 })).toThrow();
  });

  // ─── POST season/:id/duplicate ─────────────────────────────────────────────
  it('DuplicateSeasonResponseSchema parsea un Season completo (fixture de lista)', () => {
    const duplicated = {
      ...seasonFx,
      id: 'season_dup_1',
      name: `${seasonFx.name} (copia)`,
    };
    expect(() => DuplicateSeasonResponseSchema.parse(duplicated)).not.toThrow();
  });

  // ─── PATCH season/:id/status ───────────────────────────────────────────────
  it('SetSeasonStatusRequestSchema acepta un status válido y rechaza uno inválido', () => {
    expect(() => SetSeasonStatusRequestSchema.parse({ status: 'archivada' })).not.toThrow();
    expect(() => SetSeasonStatusRequestSchema.parse({ status: 'pausada' })).toThrow();
  });

  it('SetSeasonStatusRequestSchema rechaza claves inesperadas (strict)', () => {
    expect(() => SetSeasonStatusRequestSchema.parse({ status: 'activa', extra: true })).toThrow();
  });

  it('SetSeasonStatusResponseSchema parsea el Season con el status actualizado', () => {
    const updated = { ...seasonFx, status: 'completada' };
    expect(() => SetSeasonStatusResponseSchema.parse(updated)).not.toThrow();
  });

  it('UpdateSeasonRequestSchema acepta la identidad editable y rechaza campos derivados', () => {
    const parsed = UpdateSeasonRequestSchema.parse({
      name: seasonFx.name,
      sport_id: seasonFx.sport_id,
      start_date: seasonFx.start_date,
      end_date: seasonFx.end_date,
      objectives: seasonFx.objectives,
    });
    expect(parsed.name).toBe(seasonFx.name);
    expect(() => UpdateSeasonRequestSchema.parse({ ...parsed, summary: {} })).toThrow();
  });
});
