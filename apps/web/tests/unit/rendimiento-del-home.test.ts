// «Tu rendimiento» del inicio: qué se pinta y qué se calla.
//
// ─────────────────────────────────────────────────────────────────────────────
// EL TEST VIVE AQUÍ Y NO AL LADO DEL CÓDIGO
//
// `vitest.config.mts` incluye `shared/**`, `features/**` y `tests/unit/**`. NO incluye
// `components/**`, así que una prueba puesta junto a `rendimiento-del-home.ts` no se
// ejecutaría nunca y nadie se enteraría. Es el mismo modo de fallo que esta semana ya dejó
// una suite muerta importando un fixture inexistente.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ PROTEGE
//
// `PerformanceCard` está construida entera y no ha enseñado nada nunca: el mapper del
// inicio pone `performance: null` fijo porque `HomeDashboardDto` no trae ningún campo de
// rendimiento. El dato existe en `GET /api/v1/performance/summary`, y esto es el empalme.
//
// Y protege sobre todo lo que NO se rellena: el Figma dibuja «Umbral actual (CSS)»,
// «Último test» y «Próximo test», y para los tres no hay dato en ninguna parte — barrido
// sobre `api-spec/app-api.json`, cero resultados para `threshold`, `css`, `ftp`, `lastTest`
// y `nextTest`. Rellenarlos sería prometer una medición que nadie hace.

import { describe, expect, it } from 'vitest';

import { rendimientoDelInicio } from '@/components/home/rendimiento-del-home';

const TEXTOS = {
  zonesLabel: 'Dónde has entrenado · últimas 4 semanas',
  marksLabel: 'Marcas recientes',
  note: (suave: number, duro: number) => `polarizado: ${suave} % suave, ${duro} % duro`,
};

const ZONAS = [
  { id: 'z1', label: 'Z1 · Easy', pct: 38, colorVar: '--color-zone-1' },
  { id: 'z2', label: 'Z2 · Endurance', pct: 32, colorVar: '--color-zone-2' },
  { id: 'z3', label: 'Z3 · Tempo', pct: 18, colorVar: '--color-zone-3' },
  { id: 'z4', label: 'Z4 · Threshold', pct: 9, colorVar: '--color-zone-4' },
  { id: 'z5', label: 'Z5 · VO2max', pct: 3, colorVar: '--color-zone-5' },
];

const MARCAS = [
  {
    id: 'a',
    distance: '1K',
    bestTime: '3:08',
    date: '2026-08-01',
    source: 'activity' as const,
  },
  {
    id: 'b',
    distance: '5K',
    bestTime: '17:42',
    date: '2026-07-20',
    source: 'activity' as const,
  },
  {
    id: 'c',
    distance: '10K',
    bestTime: '38:10',
    date: '2026-07-01',
    source: 'activity' as const,
  },
];

// La pieza pide sólo los dos campos que lee, así que aquí no hace falta ningún `as any`:
// el tipo del argumento es exactamente lo que se construye.
type Resumen = Parameters<typeof rendimientoDelInicio>[0];
const resumen = (extra: Partial<NonNullable<Resumen>> = {}): Resumen => ({
  zoneDistribution: ZONAS,
  bestEfforts: MARCAS,
  ...extra,
});

describe('«Tu rendimiento» del inicio', () => {
  it('no se inventa umbral ni tests: esos campos se quedan sin rellenar', () => {
    const r = rendimientoDelInicio(resumen(), TEXTOS);
    expect(r?.thresholdValue).toBeUndefined();
    expect(r?.lastTestValue).toBeUndefined();
    expect(r?.nextTestValue).toBeUndefined();
  });

  it('el reparto por zonas sale del resumen, con su rótulo corto', () => {
    const r = rendimientoDelInicio(resumen(), TEXTOS);
    expect(r?.zones).toEqual([
      { zone: 1, label: 'Z1 38 %', name: 'Z1 · Easy', pct: 38 },
      { zone: 2, label: 'Z2 32 %', name: 'Z2 · Endurance', pct: 32 },
      { zone: 3, label: 'Z3 18 %', name: 'Z3 · Tempo', pct: 18 },
      { zone: 4, label: 'Z4 9 %', name: 'Z4 · Threshold', pct: 9 },
      { zone: 5, label: 'Z5 3 %', name: 'Z5 · VO2max', pct: 3 },
    ]);
  });

  it('CONTROL · el número de zona sale del `id`, no del orden', () => {
    // Ésta es la que importa: un reparto que llegue sin Z4 dejaría a Z5 pintada con el
    // color de Z4 si el número se tomara de la posición en el array.
    const r = rendimientoDelInicio(resumen({ zoneDistribution: [ZONAS[0], ZONAS[4]] }), TEXTOS);
    expect(r?.zones.map((z) => z.zone)).toEqual([1, 5]);
  });

  it('una zona con `id` que no es una zona se descarta, no se pinta como Z1', () => {
    const r = rendimientoDelInicio(
      resumen({
        zoneDistribution: [...ZONAS, { id: 'total', label: 'Total', pct: 100, colorVar: 'x' }],
      }),
      TEXTOS,
    );
    expect(r?.zones).toHaveLength(5);
  });

  it('la nota separa suave (Z1–Z2) de duro (Z4–Z5), y Z3 no entra en ninguno', () => {
    // 38 + 32 = 70 suave · 9 + 3 = 12 duro · Z3 (18) fuera a propósito: meterla en «duro»
    // haría que un plan polarizado pareciera lo contrario.
    const r = rendimientoDelInicio(resumen(), TEXTOS);
    expect(r?.zonesNote).toBe('polarizado: 70 % suave, 12 % duro');
  });

  it('las marcas se cortan a las que caben, en el orden que llegan', () => {
    const r = rendimientoDelInicio(resumen(), TEXTOS);
    expect(r?.marks).toEqual(['1K · 3:08', '5K · 17:42']);
  });

  it('CONTROL · sin reparto por zonas NO hay tarjeta', () => {
    // Sin este caso, un empalme que devolviera siempre un objeto pasaría todo lo de arriba
    // y el inicio pintaría una tarjeta con la cabecera y nada debajo.
    expect(rendimientoDelInicio(resumen({ zoneDistribution: [] }), TEXTOS)).toBeUndefined();
    expect(rendimientoDelInicio(undefined, TEXTOS)).toBeUndefined();
  });

  it('sin marcas la tarjeta sigue: el reparto por zonas se sostiene solo', () => {
    const r = rendimientoDelInicio(resumen({ bestEfforts: [] }), TEXTOS);
    expect(r).toBeDefined();
    expect(r?.marks).toEqual([]);
  });
});
