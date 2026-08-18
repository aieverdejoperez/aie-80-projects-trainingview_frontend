// Test de CONTRATO — business/invoices (listado + detalle + reglas de dominio).
//
// Verifica alineación contrato Zod ↔ fixtures MSW (spec ejecutable) y, sobre todo, que
// LOS NÚMEROS CUADRAN: suma de líneas = base imponible, y base + IVA − retención = total.
// Una factura que no suma no es un fallo de UI, es un problema legal, así que el schema
// lo rechaza en la frontera y este test lo garantiza sobre los datos de ejemplo.
// LEAN, sin red/MSW.

import { describe, expect, it } from 'vitest';

import detailsFixture from '../mocks/fixtures/business-invoice-details.json';
import listFixture from '../mocks/fixtures/business-invoices.json';
import {
  BusinessInvoiceDetailSchema,
  BusinessInvoiceSchema,
  BusinessInvoicesResponseSchema,
  RegisterPaymentRequestSchema,
} from './business-invoices.contract';

const details = Object.values(detailsFixture as Record<string, unknown>);

describe('contrato business/invoices — listado', () => {
  it('golden: el fixture parsea BusinessInvoicesResponseSchema sin lanzar', () => {
    expect(() => BusinessInvoicesResponseSchema.parse(listFixture)).not.toThrow();
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = BusinessInvoicesResponseSchema.parse(listFixture);
    expect(() => BusinessInvoicesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en una factura lanza', () => {
    const invoice = BusinessInvoicesResponseSchema.parse(listFixture).invoices[0];
    expect(() => BusinessInvoiceSchema.parse({ ...invoice, __extra: 1 })).toThrow();
  });
});

describe('contrato business/invoices — detalle', () => {
  it('golden: cada detalle del fixture parsea BusinessInvoiceDetailSchema', () => {
    expect(details.length).toBeGreaterThan(0);
    for (const detail of details) {
      expect(() => BusinessInvoiceDetailSchema.parse(detail)).not.toThrow();
    }
  });

  it('cuadra: base + IVA − retención = total, en todas', () => {
    for (const raw of details) {
      const { totals, reference } = BusinessInvoiceDetailSchema.parse(raw);
      expect(
        `${reference}:${totals.subtotalCents + totals.vatCents - totals.withholdingCents}`,
      ).toBe(`${reference}:${totals.totalCents}`);
    }
  });

  it('cuadra: la suma de las líneas es la base imponible', () => {
    for (const raw of details) {
      const { lines, totals, reference } = BusinessInvoiceDetailSchema.parse(raw);
      const sum = lines.reduce((acc, line) => acc + line.subtotalCents, 0);
      expect(`${reference}:${sum}`).toBe(`${reference}:${totals.subtotalCents}`);
    }
  });

  it('cuadra: el importe de la fila del listado es el total del detalle', () => {
    const { invoices } = BusinessInvoicesResponseSchema.parse(listFixture);
    for (const invoice of invoices) {
      const detail = BusinessInvoiceDetailSchema.parse(
        (detailsFixture as Record<string, unknown>)[invoice.id],
      );
      expect(`${invoice.reference}:${invoice.amountCents}`).toBe(
        `${invoice.reference}:${detail.totals.totalCents}`,
      );
    }
  });

  it('rechaza un desglose que no cuadra (total manipulado)', () => {
    const detail = BusinessInvoiceDetailSchema.parse(details[0]);
    expect(() =>
      BusinessInvoiceDetailSchema.parse({
        ...detail,
        totals: { ...detail.totals, totalCents: detail.totals.totalCents + 1 },
      }),
    ).toThrow();
  });

  it('rechaza una base imponible que no es la suma de las líneas', () => {
    const detail = BusinessInvoiceDetailSchema.parse(details[0]);
    expect(() =>
      BusinessInvoiceDetailSchema.parse({
        ...detail,
        totals: {
          ...detail.totals,
          subtotalCents: detail.totals.subtotalCents + 100,
        },
      }),
    ).toThrow();
  });
});

describe('contrato business/invoices — rectificación', () => {
  it('el fixture incluye la cadena completa: una rectificada y su rectificativa', () => {
    const parsed = details.map((d) => BusinessInvoiceDetailSchema.parse(d));
    const rectification = parsed.find((d) => d.kind === 'rectification');
    expect(rectification).toBeDefined();
    expect(rectification?.rectifies).not.toBeNull();

    const original = parsed.find((d) => d.id === rectification?.rectifies?.id);
    expect(original).toBeDefined();
    // La original NO desaparece: queda marcada y apuntando a quien la corrige.
    expect(original?.status).toBe('rectified');
    expect(original?.rectifiedBy?.id).toBe(rectification?.id);
  });

  it('una rectificativa por anulación lleva el importe en negativo', () => {
    const parsed = details.map((d) => BusinessInvoiceDetailSchema.parse(d));
    const rectification = parsed.find((d) => d.kind === 'rectification');
    expect(rectification?.totals.totalCents).toBeLessThan(0);
  });

  it('una rectificativa sin factura rectificada lanza', () => {
    const parsed = details.map((d) => BusinessInvoiceDetailSchema.parse(d));
    const rectification = parsed.find((d) => d.kind === 'rectification');
    expect(() =>
      BusinessInvoiceDetailSchema.parse({ ...rectification, rectifies: null }),
    ).toThrow();
  });

  it('una factura ordinaria que dice rectificar a otra lanza', () => {
    const parsed = details.map((d) => BusinessInvoiceDetailSchema.parse(d));
    const standard = parsed.find((d) => d.kind === 'standard');
    const rectification = parsed.find((d) => d.kind === 'rectification');
    expect(() =>
      BusinessInvoiceDetailSchema.parse({
        ...standard,
        rectifies: rectification?.rectifies,
      }),
    ).toThrow();
  });
});

describe('contrato business/invoices — cobro', () => {
  it('request: método válido pasa; método desconocido y clave extra lanzan', () => {
    expect(() => RegisterPaymentRequestSchema.parse({ method: 'transfer' })).not.toThrow();
    expect(() =>
      RegisterPaymentRequestSchema.parse({
        method: 'card',
        paidAtUtc: '2026-08-07T10:00:00+00:00',
      }),
    ).not.toThrow();
    expect(() => RegisterPaymentRequestSchema.parse({ method: 'bitcoin' })).toThrow();
    expect(() => RegisterPaymentRequestSchema.parse({ method: 'cash', __extra: 1 })).toThrow();
  });
});
