// Test de CONTRATO — business/billing (facturas).
//
// Verifica que el contrato Zod y su fixture MSW (la spec ejecutable) están
// alineados: el fixture parsea el response schema, los schemas son `.strict()`
// y el shape de item es válido. LEAN y determinista: sin red, sin MSW, sin
// providers — importa schema + fixture directo. NO toca contrato/mock/fixture.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/business-invoices.json';
import {
  BusinessInvoiceSchema,
  BusinessInvoicesResponseSchema,
} from './business-invoices.contract';

describe('contrato business/invoices', () => {
  it('golden: el fixture parsea BusinessInvoicesResponseSchema sin lanzar', () => {
    expect(() => BusinessInvoicesResponseSchema.parse(fixture)).not.toThrow();
  });

  it('golden: cada factura del fixture parsea BusinessInvoiceSchema', () => {
    const parsed = BusinessInvoicesResponseSchema.parse(fixture);
    for (const invoice of parsed.invoices) {
      expect(() => BusinessInvoiceSchema.parse(invoice)).not.toThrow();
    }
  });

  it('strict: una clave extra en la respuesta lanza', () => {
    const valid = BusinessInvoicesResponseSchema.parse(fixture);
    expect(() => BusinessInvoicesResponseSchema.parse({ ...valid, __extra: 1 })).toThrow();
  });

  it('strict: una clave extra en una factura lanza', () => {
    const invoice = BusinessInvoicesResponseSchema.parse(fixture).invoices[0];
    expect(() => BusinessInvoiceSchema.parse({ ...invoice, __extra: 1 })).toThrow();
  });
});
