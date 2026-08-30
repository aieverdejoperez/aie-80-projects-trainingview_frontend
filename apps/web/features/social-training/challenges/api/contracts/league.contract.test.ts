// El contrato de la liga contra su propio fixture, que es la spec ejecutable.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE ESTAS PRUEBAS EVITAN DE VERDAD
//
// Una tabla de clasificación puede contradecirse sin que nada falle: el 4º con más
// kilómetros que el 3º, un tramo que dice «12 plazas» y enseña 15 personas, o el hueco
// «te faltan 38 km» que no coincide con la resta de la tabla. Nada de eso da error: se
// pinta perfecto y miente. Por eso se comprueban las cuentas, no sólo que valide.

import { describe, expect, it } from 'vitest';

import fixture from '../mocks/fixtures/league.json';
import fixturePatrocinados from '../mocks/fixtures/sponsored.json';
import { MyLeagueResponseSchema } from './league.contract';
import { SponsoredChallengesResponseSchema } from './sponsored.contract';

const parseada = MyLeagueResponseSchema.parse(fixture);
const liga = parseada.league;

describe('El contrato de la liga', () => {
  it('valida su fixture en estricto', () => {
    expect(liga).not.toBeNull();
  });

  it('trae EXACTAMENTE tres tramos', () => {
    expect(liga?.tiers).toHaveLength(3);
    expect(liga?.tiers.map((t) => t.kind)).toEqual(['promote', 'stay', 'relegate']);
  });

  it('la tabla va ordenada de más a menos, sin empates', () => {
    const valores = liga?.standings.map((m) => m.value) ?? [];
    expect(valores).toHaveLength(liga?.size ?? 0);
    expect([...valores].sort((a, b) => b - a)).toEqual(valores);
    expect(new Set(valores).size).toBe(valores.length);
  });

  it('los puestos van del 1 al último, sin saltos', () => {
    expect(liga?.standings.map((m) => m.rank)).toEqual(
      Array.from({ length: liga?.size ?? 0 }, (_, i) => i + 1),
    );
  });

  it('cada tramo cuadra con sus plazas: caras + los que sobran', () => {
    for (const t of liga?.tiers ?? []) {
      expect(t.rangeTo - t.rangeFrom + 1).toBe(t.slots);
      expect(t.members.length + t.overflowCount).toBe(t.slots);
    }
    const plazas = (liga?.tiers ?? []).reduce((n, t) => n + t.slots, 0);
    expect(plazas).toBe(liga?.size);
  });

  it('hay UNA sola persona marcada como yo, y su puesto es `myRank`', () => {
    const yo = (liga?.standings ?? []).filter((m) => m.isMe);
    expect(yo).toHaveLength(1);
    expect(yo[0]?.rank).toBe(liga?.myRank);
  });

  it('el tramo que dice «tú estás aquí» es el que me contiene de verdad', () => {
    const conMigo = (liga?.tiers ?? []).filter((t) => t.containsMe);
    expect(conMigo).toHaveLength(1);
    const t = conMigo[0];
    expect(liga?.myRank).toBeGreaterThanOrEqual(t?.rangeFrom ?? 0);
    expect(liga?.myRank).toBeLessThanOrEqual(t?.rangeTo ?? 0);
  });

  it('«te faltan N» ES la resta de la tabla, no un número escrito a mano', () => {
    const gap = (liga?.tiers ?? []).map((t) => t.note).find((n) => n.kind === 'gap');
    expect(gap?.kind).toBe('gap');
    if (gap?.kind !== 'gap') return;
    const yo = liga?.standings.find((m) => m.isMe);
    const objetivo = liga?.standings.find((m) => m.rank === gap.targetRank);
    expect((objetivo?.value ?? 0) - (yo?.value ?? 0)).toBe(gap.value);
  });

  it('«N lleva X» ES el primero de la tabla', () => {
    const lider = (liga?.tiers ?? []).map((t) => t.note).find((n) => n.kind === 'leader');
    if (lider?.kind !== 'leader') throw new Error('falta la nota del líder');
    const primero = liga?.standings.find((m) => m.rank === 1);
    expect(lider.value).toBe(primero?.value);
    expect(primero?.displayName.startsWith(lider.name)).toBe(true);
  });
});

describe('El contrato de los retos con premio', () => {
  const patro = SponsoredChallengesResponseSchema.parse(fixturePatrocinados);

  it('valida su fixture en estricto y trae los dos del nodo', () => {
    expect(patro.items).toHaveLength(2);
  });

  it('cada uno trae sus bases: un sorteo sin condiciones no se puede ofrecer', () => {
    for (const item of patro.items) {
      expect(item.rules.length).toBeGreaterThan(0);
    }
  });

  it('el recuento de apuntados no es menor que las caras que se enseñan', () => {
    for (const item of patro.items) {
      expect(item.participantCount).toBeGreaterThanOrEqual(
        item.participants.length + item.overflowCount,
      );
    }
  });
});
