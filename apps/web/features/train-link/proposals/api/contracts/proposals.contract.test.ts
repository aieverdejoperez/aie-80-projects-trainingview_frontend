// Test de CONTRATO — train-link/proposals (GET · POST crear · PATCH responder).
//
// Verifica golden parse del listado + `.strict()`, los dos request schemas
// (create / update) válido+inválido, y que el response del POST (construido por
// el handler sin fixture) se valida con un objeto mínimo válido. LEAN, sin red.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/proposals.json';
import {
  CreateProposalRequestSchema,
  CreateProposalResponseSchema,
  ProposalSchema,
  ProposalsResponseSchema,
  UpdateProposalRequestSchema,
} from './proposals.contract';

describe('contrato train-link/proposals', () => {
  it('golden: el fixture parsea ProposalsResponseSchema sin lanzar', () => {
    expect(() => ProposalsResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada propuesta del fixture parsea ProposalSchema', () => {
    const parsed = ProposalsResponseSchema.parse(fixture);
    for (const proposal of parsed.proposals) {
      expect(() => ProposalSchema.parse(proposal)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = ProposalsResponseSchema.parse(fixture);
    expect(() => ProposalsResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en una propuesta lanza', () => {
    const proposal = ProposalsResponseSchema.parse(fixture).proposals[0];
    expect(() => ProposalSchema.parse({ ...proposal, __extra: 1 })).toThrow();
  });

  it('request: CreateProposalRequest válido pasa', () => {
    expect(() =>
      CreateProposalRequestSchema.parse({
        coachId: 'coach-ana-ruiz',
        athleteId: 'athlete-self',
        serviceName: 'Plan maratón',
        priceCents: 24000,
        currency: 'EUR',
      }),
    ).not.toThrow();
  });

  it('request: CreateProposalRequest sin coachId lanza', () => {
    expect(() =>
      CreateProposalRequestSchema.parse({
        athleteId: 'athlete-self',
        serviceName: 'Plan maratón',
        priceCents: 24000,
        currency: 'EUR',
      }),
    ).toThrow();
  });

  it('request: UpdateProposalRequest acepta accepted/rejected', () => {
    expect(() => UpdateProposalRequestSchema.parse({ status: 'accepted' })).not.toThrow();
    expect(() => UpdateProposalRequestSchema.parse({ status: 'rejected' })).not.toThrow();
  });

  it('request: UpdateProposalRequest con status no permitido (sent) lanza', () => {
    expect(() => UpdateProposalRequestSchema.parse({ status: 'sent' })).toThrow();
  });

  it('response POST: una propuesta mínima (nace en estado sent) valida CreateProposalResponseSchema', () => {
    // El handler POST construye este shape sin fixture: id + status:sent +
    // createdAtUtc + eco del body. Construimos el mínimo válido equivalente.
    const created = {
      id: 'prop-test',
      coachId: 'coach-ana-ruiz',
      athleteId: 'athlete-self',
      status: 'sent',
      serviceName: 'Plan maratón',
      priceCents: 24000,
      currency: 'EUR',
      createdAtUtc: '2026-06-06T10:00:00+00:00',
    };
    expect(() => CreateProposalResponseSchema.parse(created)).not.toThrow();
  });
});
