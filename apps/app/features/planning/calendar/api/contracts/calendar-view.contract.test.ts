// Tests de contrato — calendar-view (GET activities/calendar).
// La respuesta es un ARRAY directo de CalendarEventHeader (no envuelto). El
// fixture calendar-view.json refleja la verdad del backend real (record .NET).
// El request es una interfaz TS plana (sin Zod) → no hay Test 3 de request.

import { describe, expect, it } from 'vitest';

import calendarViewFx from '../mocks/fixtures/calendar-view.json';
import { CalendarEventHeaderSchema, CalendarViewResponseSchema } from './calendar-view.contract';

describe('contrato calendar-view', () => {
  // ─── Test 1 · golden: el array de cabeceras parsea ─────────────────────────
  it('el fixture calendar-view (array directo) parsea contra CalendarViewResponseSchema', () => {
    expect(() => CalendarViewResponseSchema.parse(calendarViewFx)).not.toThrow();
  });

  // ─── Test 2 · strict: clave inesperada en una cabecera lanza ───────────────
  it('rechaza una clave inesperada en CalendarEventHeader (strict muerde)', () => {
    const [first] = CalendarViewResponseSchema.parse(calendarViewFx);
    expect(() => CalendarEventHeaderSchema.parse({ ...first, __extra: 1 })).toThrow();
  });

  // ─── subtitle es nullable (no optional): null parsea, omitirlo lanza ────────
  it('acepta subtitle null y rechaza la cabecera si subtitle está ausente', () => {
    const [first] = CalendarViewResponseSchema.parse(calendarViewFx);
    expect(() => CalendarEventHeaderSchema.parse({ ...first, subtitle: null })).not.toThrow();
    const { subtitle: _subtitle, ...sinSubtitle } = first!;
    expect(() => CalendarEventHeaderSchema.parse(sinSubtitle)).toThrow();
  });
});
