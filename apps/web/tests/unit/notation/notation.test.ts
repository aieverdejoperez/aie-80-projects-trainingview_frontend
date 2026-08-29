/**
 * notation.test.ts — Tests del parser, renderer y validador
 *
 * Usa las sesiones de ejemplo de la notación v3.2 (§11, §12) y las sesiones
 * de biblioteca reescritas en EJEMPLOS-NOTACION-BIBLIOTECA.md como corpus
 * de validación.
 *
 * Para ejecutar: npx tsx --test notation.test.ts
 * (requiere Node 18+ con test runner nativo, o vitest/jest si se prefiere)
 */

import {
  type Container,
  type ExerciseLine,
  type NotationSession,
  calculateTotals,
  parseSession,
  renderSession,
  validateSession,
} from '@tv/notation';
import { describe, expect, it } from 'vitest';

// ═══════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════

/** Parsea y comprueba que no hay errores de validación bloqueantes. */
function parseAndValidate(text: string): NotationSession {
  const session = parseSession(text);
  const issues = validateSession(session);
  const errors = issues.filter((i) => i.severity === 'error');
  if (errors.length > 0) {
    throw new Error(
      `Validación fallida:\n${errors.map((e) => `  [§15.${e.rule}] ${e.message}`).join('\n')}`,
    );
  }
  return session;
}

/** Comprueba que el roundtrip (texto → parse → render) produce el mismo texto. */
function assertRoundtrip(text: string): void {
  const session = parseSession(text);
  const rendered = renderSession(session);
  // Normalizar espacios en blanco finales y saltos de línea para comparar
  const normalize = (s: string) =>
    s
      .split('\n')
      .map((l) => l.trimEnd())
      .join('\n')
      .trim();
  expect(normalize(rendered)).toBe(normalize(text));
}

// ═══════════════════════════════════════════════════════════════════════════
// §11 — EJEMPLOS DE LA NOTACIÓN
// ═══════════════════════════════════════════════════════════════════════════

describe('§11 — Ejemplos de lo simple a lo completo', () => {
  it('§11.1 — Lo mínimo: 400m Z1', () => {
    const text = '- 400m | Z1 |';
    const session = parseAndValidate(text);

    expect(session.blocks).toHaveLength(1);
    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.type).toBe('exercise');
    expect(item.multiplier).toBe(1);
    expect(item.volume.value).toBe(400);
    expect(item.volume.unit).toBe('meters');
    expect(item.intensity).toBe('Z1');
    expect(item.exercise).toBeUndefined(); // Crol es default, no se escribe

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(400);
    expect(totals.restSeconds).toBe(0);
  });

  it('§11.2 — Repeticiones: 8x100m Z2 d./20"', () => {
    const text = '- 8x100m | Z2 | d./20" |';
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.multiplier).toBe(8);
    expect(item.volume.value).toBe(100);
    expect(item.intensity).toBe('Z2');
    expect(item.rest?.mode).toBe('d');
    expect(item.rest?.seconds).toBe(20);

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(800);
    // 7 pausas de 20" = 140" = 2'20"
    expect(totals.restSeconds).toBe(140);
  });

  it('§11.3 — Otro estilo: 6x100m Esp. Z1 d./20"', () => {
    const text = '- 6x100m | Esp. | Z1 | d./20" |';
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.exercise).toBe('Esp.');
    expect(item.multiplier).toBe(6);

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(600);
    expect(totals.restSeconds).toBe(100); // 5 × 20"
  });

  it('§11.4 — Composición: 6x100m 50mCrol/50mEsp. Z1 d./20"', () => {
    const text = '- 6x100m | 50m Crol/50m Esp. | Z1 | d./20" |';
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.composition).toHaveLength(2);
    expect(item.composition?.[0].volumeValue).toBe(50);
    expect(item.composition?.[0].exercise).toBe('Crol');
    expect(item.composition?.[1].volumeValue).toBe(50);
    expect(item.composition?.[1].exercise).toBe('Esp.');

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(600);
  });

  it('§11.5 — Material: 6x100m Esp. Z1 d./20" Pull-Palas', () => {
    const text = '- 6x100m | Esp. | Z1 | d./20" | Pull - Palas |';
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.materials).toHaveLength(2);
    expect(item.materials?.[0].name).toBe('Pull');
    expect(item.materials?.[1].name).toBe('Palas');
  });

  it('§11.6 — Técnica con ejercicio: 8x50m Tec Doble Entrada Z1 d./15" Aletas', () => {
    const text = '- 8x50m | Tec Doble Entrada | Z1 | d./15" | Aletas |';
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.exercise).toBe('Tec Doble Entrada');

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(400);
    expect(totals.restSeconds).toBe(105); // 7 × 15"
  });

  it("§11.8 — Tiempo de salida: 8x100m Z2 c./2'", () => {
    const text = "- 8x100m | Z2 | c./2' |";
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.rest?.mode).toBe('c');
    expect(item.rest?.seconds).toBe(120);

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(800);
    // El ciclo c./ NO se suma como pausa (§10 regla 5)
    expect(totals.restSeconds).toBe(0);
  });

  it("§11.9 — Serie: 3x(4x100m + 100m Suave) d./2'", () => {
    const text = `- 3x | d./2':
    - 4x100m | Z3 | d./20" |
    - 100m Suave`;
    const session = parseAndValidate(text);

    const container = session.blocks[0].items[0] as Container;
    expect(container.type).toBe('container');
    expect(container.multiplier).toBe(3);
    expect(container.rest?.seconds).toBe(120);
    expect(container.items).toHaveLength(2);

    const totals = calculateTotals(session);
    // 3 × (4×100 + 100) = 3 × 500 = 1500
    expect(totals.distanceMeters).toBe(1500);
    // Pausa interna: 3 × (3×20") = 180" + 2 × 120" = 420" = 7 min
    expect(totals.restSeconds).toBe(420);
  });

  it('§11.10 — Bloque, serie e intervalo: 3200m 20\'30"', () => {
    const text = `- 2x | d./5':
    - 3x | d./2':
        - 6x50m | 25m Marip./25m Crol | Z3 | d./15" | Aletas |
        - 100m Suave
    - 400m | Esp. | Z2 |`;
    const session = parseAndValidate(text);

    const totals = calculateTotals(session);
    // 2 × (3 × (6×50 + 100) + 400) = 2 × (3 × 400 + 400) = 2 × 1600 = 3200
    expect(totals.distanceMeters).toBe(3200);
    // Pausa: compleja, verificar contra §11.10: 20'30" = 1230"
    expect(totals.restSeconds).toBe(1230);
  });

  it("§11.12 — Volumen por tiempo: 6x2' Z3 d./1'", () => {
    const text = "- 6x2' | Z3 | d./1' |";
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.volume.unit).toBe('time');
    expect(item.volume.value).toBe(120); // 2' = 120"

    const totals = calculateTotals(session);
    expect(totals.timeSeconds).toBe(720); // 6 × 120"
    expect(totals.distanceMeters).toBe(0);
    expect(totals.restSeconds).toBe(300); // 5 × 60"
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// §6 — DESGLOSE POR REPETICIONES
// ═══════════════════════════════════════════════════════════════════════════

describe('§6 — Desglose por repeticiones', () => {
  it('§6.2 — Varía intensidad, descanso común', () => {
    const text = `- 4x200m | d./40" |
    - 1º-2º   Estilos | Z2 |
    - 3º-4º   Crol | Z3 |`;
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.breakdown).toHaveLength(2);
    expect(item.breakdown?.[0].from).toBe(1);
    expect(item.breakdown?.[0].to).toBe(2);
    expect(item.breakdown?.[0].exercise).toBe('Estilos');
    expect(item.breakdown?.[0].intensity).toBe('Z2');
    expect(item.breakdown?.[1].from).toBe(3);
    expect(item.breakdown?.[1].to).toBe(4);

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(800);
    // 3 pausas × 40" = 120" = 2 min
    expect(totals.restSeconds).toBe(120);
  });

  it('§6.3 — Varía todo (16x50m)', () => {
    const text = `- 16x50m
    - 1º-4º     Tec Doble Entrada | Z1 | d./10" |
    - 5º-8º     Crol | Z3 | d./30" |
    - 9º-12º    25m Marip./25m Crol | Z2 | d./15" |
    - 13º-16º   Crol | Z3 | d./30" |`;
    const session = parseAndValidate(text);

    const item = session.blocks[0].items[0] as ExerciseLine;
    expect(item.breakdown).toHaveLength(4);
    expect(item.multiplier).toBe(16);

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(800);
    // Pausa: (3×10) + (3×30) + (3×15) + (3×30) = 30+90+45+90 = 255"
    // Pero la última rep del intervalo no lleva pausa, hay que contar bien.
    // 1º-4º: 3 pausas × 10" = 30"
    // 5º-8º: 3 pausas × 30" = 90" (+ la transición de 4º→5º usa d./10" del tramo anterior? No.)
    // La regla §10.3: cada rep lleva la pausa de su propio tramo, salvo la última del intervalo
    // Rep1:d./10", Rep2:d./10", Rep3:d./10", Rep4:d./10"(entre tramos),
    // Rep5:d./30", Rep6:d./30", Rep7:d./30", Rep8:d./30"(entre tramos),
    // Rep9:d./15", Rep10:d./15", Rep11:d./15", Rep12:d./15"(entre tramos),
    // Rep13:d./30", Rep14:d./30", Rep15:d./30", Rep16: SIN pausa (cierra intervalo)
    // = 3×10 + 1×10 + 3×30 + 1×30 + 3×15 + 1×15 + 3×30 - 30 (quitamos la última)
    // Hmm, the spec says: 5'10" = 310"
    // Let me count: 15 pausas total (16 reps - 1)
    // Each rep gets its tramo's rest except the 16th
    // Reps 1-4: rest = 10". Reps 1,2,3 give pauses. Rep 4 gives pause (between 4th and 5th).
    // No wait: §10.3 says "each rep carries its own tramo's rest, except the last of the entire interval"
    // So rep 4 DOES carry d./10" (it's not the last of the interval)
    // Reps 1-3: 3×10 = 30, Rep 4: 10 (transition to next tramo)
    // Reps 5-7: 3×30 = 90, Rep 8: 30
    // Reps 9-11: 3×15 = 45, Rep 12: 15
    // Reps 13-15: 3×30 = 90
    // Rep 16: 0 (cierra)
    // Total: 30+10+90+30+45+15+90 = 310" = 5'10" ✓
    expect(totals.restSeconds).toBe(310);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// §12 — SESIÓN COMPLETA
// ═══════════════════════════════════════════════════════════════════════════

describe('§12 — Sesión completa', () => {
  it('Sesión de ejemplo del §12: 3400m, 11\'50"', () => {
    const text = `- 600m | 200m Crol/200m Esp./100m Pies Crol/100m Pull | Z1 |

- 8x50m | Prog | Z2 | d./20" |

- 3x | d./2':
    - 4x100m | Z3 | d./20" |
    - 100m Suave

- 2x | d./1':
    - 4x50m | Tec | Z1 | d./15" | Tuba - Aletas |
        - 1º-2º   Punto Muerto |
        - 3º-4º   Doble Entrada |
    - 100m Suave

- 300m | 150m Esp./150m Brz. | Suave |`;

    const session = parseAndValidate(text);
    expect(session.blocks).toHaveLength(5);

    const totals = calculateTotals(session);
    expect(totals.distanceMeters).toBe(3400);
    // Pausa conocida: 11'50" = 710"
    // Bloque 2: 7 × 20" = 140"
    // Bloque 3: 3 × (3 × 20") + 2 × 120" = 180 + 240 = 420"
    // Bloque 4: 2 × (3 × 15") + 1 × 60" = 90 + 60 = 150"
    // Total: 140 + 420 + 150 = 710" = 11'50" ✓
    expect(totals.restSeconds).toBe(710);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// §18 — ATRIBUTOS DE SESIÓN
// ═══════════════════════════════════════════════════════════════════════════

describe('§18 — Atributos de sesión', () => {
  it('Sesión con atributos', () => {
    const text = `Selectiva · Principal · Desarrollo

- 600m | 200m Crol/200m Esp./100m Pies Crol/100m Pull | Z1 |

- 8x50m | Prog | Z2 | d./20" |`;

    const session = parseAndValidate(text);
    expect(session.attributes?.type).toBe('Selectiva');
    expect(session.attributes?.role).toBe('Principal');
    expect(session.attributes?.load).toBe('Desarrollo');
    expect(session.blocks).toHaveLength(2);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// §15 — VALIDACIONES
// ═══════════════════════════════════════════════════════════════════════════

describe('§15 — Validaciones bloqueantes', () => {
  it('Regla 1: composición que NO suma → error', () => {
    const text = '- 6x100m | 40m Crol/50m Esp. | Z1 |';
    const session = parseSession(text);
    const issues = validateSession(session);
    expect(issues.some((i) => i.rule === 1 && i.severity === 'error')).toBe(true);
  });

  it('Regla 2: desglose con hueco → error', () => {
    const text = `- 8x50m
    - 1º-3º   Crol | Z2 |
    - 5º-8º   Esp. | Z3 |`;
    // Falta 4º
    const session = parseSession(text);
    const issues = validateSession(session);
    expect(issues.some((i) => i.rule === 2 && i.severity === 'error')).toBe(true);
  });

  it('Regla 2: desglose con solape → error', () => {
    const text = `- 8x50m
    - 1º-4º   Crol | Z2 |
    - 4º-8º   Esp. | Z3 |`;
    // 4º aparece dos veces
    const session = parseSession(text);
    const issues = validateSession(session);
    expect(issues.some((i) => i.rule === 2 && i.severity === 'error')).toBe(true);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// ROUNDTRIP — parse → render → parse produce el mismo resultado
// ═══════════════════════════════════════════════════════════════════════════

describe('Roundtrip: parse → render → parse', () => {
  it('Línea simple', () => assertRoundtrip('- 400m | Z1 |'));
  it('Con repeticiones y descanso', () => assertRoundtrip('- 8x100m | Z2 | d./20" |'));
  it('Con material', () => assertRoundtrip('- 6x100m | Esp. | Z1 | d./20" | Pull - Palas |'));

  it('Serie', () =>
    assertRoundtrip(`- 3x | d./2':
    - 4x100m | Z3 | d./20" |
    - 100m Suave`));

  it('Sesión completa §12', () =>
    assertRoundtrip(`- 600m | 200m Crol/200m Esp./100m Pies Crol/100m Pull | Z1 |

- 8x50m | Prog | Z2 | d./20" |

- 3x | d./2':
    - 4x100m | Z3 | d./20" |
    - 100m Suave

- 2x | d./1':
    - 4x50m | Tec | Z1 | d./15" | Tuba - Aletas |
        - 1º-2º   Punto Muerto |
        - 3º-4º   Doble Entrada |
    - 100m Suave

- 300m | 150m Esp./150m Brz. | Suave |`));
});
