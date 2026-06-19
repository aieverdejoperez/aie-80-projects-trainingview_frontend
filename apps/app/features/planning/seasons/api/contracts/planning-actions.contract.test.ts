// Tests de contrato — planning-actions (delete / duplicate / status, F1).
// Sin red, sin MSW: validamos las shapes request/response de las acciones del
// listado contra sus schemas Zod. El fixture de detalle ES la spec de la
// respuesta de duplicate (Planning completo) y de setPlanningStatus.

import { describe, expect, it } from 'vitest';

import planningDetailFx from '../mocks/fixtures/planning-detail.json';
import {
  DeletePlanningResponseSchema,
  DuplicatePlanningResponseSchema,
  SetPlanningStatusRequestSchema,
  SetPlanningStatusResponseSchema,
} from './planning-actions.contract';

describe('contrato planning-actions', () => {
  // ─── DELETE season/:id ─────────────────────────────────────────────────────
  it('DeletePlanningResponseSchema acepta { ok: true }', () => {
    expect(() => DeletePlanningResponseSchema.parse({ ok: true })).not.toThrow();
  });

  it('DeletePlanningResponseSchema rechaza { ok: false } y claves extra (strict)', () => {
    expect(() => DeletePlanningResponseSchema.parse({ ok: false })).toThrow();
    expect(() => DeletePlanningResponseSchema.parse({ ok: true, extra: 1 })).toThrow();
  });

  // ─── POST season/:id/duplicate ─────────────────────────────────────────────
  it('DuplicatePlanningResponseSchema parsea un Planning completo (fixture de detalle)', () => {
    const duplicated = { ...planningDetailFx, id: 'planning_duplicated_mock' };
    expect(() => DuplicatePlanningResponseSchema.parse(duplicated)).not.toThrow();
  });

  // ─── PATCH season/:id/status ───────────────────────────────────────────────
  it('SetPlanningStatusRequestSchema acepta un status válido y rechaza uno inválido', () => {
    expect(() => SetPlanningStatusRequestSchema.parse({ status: 'archivada' })).not.toThrow();
    expect(() => SetPlanningStatusRequestSchema.parse({ status: 'pausada' })).toThrow();
  });

  it('SetPlanningStatusRequestSchema rechaza claves inesperadas (strict)', () => {
    expect(() => SetPlanningStatusRequestSchema.parse({ status: 'activa', extra: true })).toThrow();
  });

  it('SetPlanningStatusResponseSchema parsea el Planning con el status actualizado', () => {
    const updated = { ...planningDetailFx, status: 'completada' };
    expect(() => SetPlanningStatusResponseSchema.parse(updated)).not.toThrow();
  });
});
