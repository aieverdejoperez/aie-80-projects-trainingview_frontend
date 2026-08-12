import { describe, expect, it } from 'vitest';
import type { AthleteSummary } from '../api/contracts/athletes.contract';
import { type AttentionItem, buildAttentionList } from './athlete-attention';

/** Primer aviso de la lista. Falla ruidosamente si no hay ninguno, que es lo que quieres
 *  saber cuando el test empieza a mentir. */
function first(items: AttentionItem[]): AttentionItem {
  const [item] = items;
  if (!item) throw new Error('se esperaba al menos un aviso y la lista vino vacía');
  return item;
}

/** Atleta sano: cumple, va en carga y tiene sesión programada. Nada que avisar. */
function athlete(patch: Partial<AthleteSummary> = {}): AthleteSummary {
  return {
    id: 'ath-1',
    name: 'Ana Serrano',
    handle: 'ana',
    avatarUrl: null,
    sport: 'swimming',
    status: 'active',
    weeklyLoad: 420,
    plannedLoad: 450,
    completedSessions: 11,
    plannedSessions: 12,
    planName: 'Plan base',
    planPriceCents: 6000,
    nextSessionAtUtc: '2026-08-07T07:00:00Z',
    sikuGrade: null,
    paymentOverdue: false,
    // Un atleta sano TIENE temporada. Sin ella salta `no_season`, que es justo lo que se
    // quiere poder distinguir de "no tiene sesión el jueves".
    season: {
      id: 'ath-1-season',
      name: 'Temporada 2026',
      phase: 'Base',
      weekIndex: 4,
      weekCount: 16,
      targetEventName: null,
      targetEventDateUtc: null,
    },
    ...patch,
  };
}

describe('buildAttentionList', () => {
  it('no avisa de quien está bien', () => {
    expect(buildAttentionList([athlete()])).toEqual([]);
  });

  it('avisa de la sobrecarga con la cifra que la justifica', () => {
    const item = first(buildAttentionList([athlete({ weeklyLoad: 600, plannedLoad: 435 })]));
    expect(item.reason).toBe('overload');
    expect(item.value).toBe('+38 %');
    expect(item.level).toBe('bad');
  });

  it('no repite el mismo problema como carga y como riesgo', () => {
    const items = buildAttentionList([
      athlete({ status: 'risk', weeklyLoad: 600, plannedLoad: 435 }),
    ]);
    expect(items).toHaveLength(1);
    expect(first(items).reason).toBe('overload');
    // El estado `risk` no suma un motivo extra: es el mismo hecho contado dos veces.
    expect(first(items).alsoCount).toBe(0);
  });

  it('usa el estado de riesgo cuando la carga no lo explica', () => {
    const item = first(buildAttentionList([athlete({ status: 'risk' })]));
    expect(item.reason).toBe('risk');
  });

  it('no persigue a quien está en descanso por no tener sesión programada', () => {
    expect(buildAttentionList([athlete({ status: 'resting', nextSessionAtUtc: null })])).toEqual(
      [],
    );
  });

  it('sí avisa cuando un atleta activo se queda sin plan por delante', () => {
    const item = first(buildAttentionList([athlete({ nextSessionAtUtc: null })]));
    expect(item.reason).toBe('no_plan');
    expect(item.level).toBe('warn');
  });

  it('distingue no tener TEMPORADA de no tener la sesión del jueves', () => {
    // Sin temporada pero con sesión programada: el motivo es la temporada, no el plan.
    const sinTemporada = first(buildAttentionList([athlete({ season: null })]));
    expect(sinTemporada.reason).toBe('no_season');
    expect(sinTemporada.alsoCount).toBe(0);

    // Y al revés: con temporada y sin sesión por delante, el motivo es el plan. Es el
    // caso de CONTROL — si los dos avisos fueran el mismo hecho, este saldría 'no_season'.
    const sinSesion = first(buildAttentionList([athlete({ nextSessionAtUtc: null })]));
    expect(sinSesion.reason).toBe('no_plan');
  });

  it('no persigue por falta de temporada a quien está en pausa', () => {
    expect(buildAttentionList([athlete({ status: 'paused', season: null })])).toEqual([]);
  });

  it('da UNA fila por atleta y cuenta los motivos restantes', () => {
    const items = buildAttentionList([
      athlete({
        weeklyLoad: 600,
        plannedLoad: 435,
        completedSessions: 6,
        plannedSessions: 12,
        paymentOverdue: true,
      }),
    ]);
    expect(items).toHaveLength(1);
    expect(first(items).reason).toBe('overload');
    expect(first(items).alsoCount).toBe(2);
  });

  it('ordena por gravedad y, a igualdad, por número de motivos', () => {
    const items = buildAttentionList([
      athlete({ id: 'deuda', paymentOverdue: true }),
      athlete({ id: 'flojo', completedSessions: 6, plannedSessions: 12 }),
      athlete({ id: 'pasado', weeklyLoad: 600, plannedLoad: 435 }),
      athlete({ id: 'sin-plan', nextSessionAtUtc: null }),
    ]);
    expect(items.map((i) => i.athleteId)).toEqual(['pasado', 'flojo', 'sin-plan', 'deuda']);
  });
});
