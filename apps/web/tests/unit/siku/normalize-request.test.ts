// Tests de la normalización de peticiones (SIKU_LEARNING_SPEC.md §3.1 — F1 la usa
// para siku_turns.prompt_hash; F3 reutilizará la MISMA función para pattern_key).
// Funciones puras — determinismo y estabilidad frente a variaciones superficiales.

import { contextBucket, normalizeRequest } from '@tv/siku/learning';
import type { SikuContext } from '@tv/siku/schemas';
import { describe, expect, it } from 'vitest';

describe('normalizeRequest (§3.1)', () => {
  it('paso 1: strip acentos + lowercase + colapso de whitespace', () => {
    expect(normalizeRequest('  TÉCNICA   de\tCROL  ')).toBe(normalizeRequest('tecnica crol'));
  });

  it('paso 2: canoniza notación de series, zonas y unidades', () => {
    expect(normalizeRequest('8 x 50')).toBe('8x50');
    expect(normalizeRequest('8×50')).toBe('8x50');
    expect(normalizeRequest('Z 3')).toBe('z3');
    expect(normalizeRequest('400 mts')).toBe('400m');
    expect(normalizeRequest('descanso 30 seg')).toBe(normalizeRequest('descanso 30'));
    expect(normalizeRequest('5 min calentamiento')).toBe(normalizeRequest("5' calentamiento"));
  });

  it('paso 3: elimina stopwords de cortesía sin tocar el contenido deportivo', () => {
    expect(normalizeRequest('Porfa hazme una sesión de 8x50 Z3 espalda')).toBe(
      normalizeRequest('8x50 z3 espalda'),
    );
  });

  it('paso 4: ordena tokens no ordinales pero conserva el orden de las series', () => {
    // El material/estilo puede llegar en cualquier orden → mismo resultado.
    expect(normalizeRequest('8x50 z3 aletas espalda')).toBe(
      normalizeRequest('8x50 z3 espalda aletas'),
    );
    // Los ordinales (series) NO se reordenan entre sí.
    expect(normalizeRequest('4x100 8x50')).toBe('4x100 8x50');
    expect(normalizeRequest('8x50 4x100')).toBe('8x50 4x100');
  });

  it('es determinista para peticiones equivalentes escritas distinto (caso pattern-key)', () => {
    const a = normalizeRequest('Quiero una sesión de técnica de crol, 8 x 50 en Z 3 con aletas');
    const b = normalizeRequest('hazme 8x50 z3 tecnica crol con aletas porfa');
    expect(a).toBe(b);
  });
});

function contextWith(tsb?: number): SikuContext {
  return {
    surface: 'session_generator',
    userId: 'u1',
    sport: 'swimming',
    currentRoute: '/es/planning',
    ...(tsb === undefined ? {} : { currentLoadMetrics: { ctl: 50, atl: 40, tsb } }),
  };
}

describe('contextBucket (§3.1)', () => {
  it('discretiza TSB en los 5 tramos del spec', () => {
    expect(contextBucket(contextWith(-30))).toBe('muy_fatigado|poolna');
    expect(contextBucket(contextWith(-10))).toBe('fatigado|poolna');
    expect(contextBucket(contextWith(0))).toBe('neutro|poolna');
    expect(contextBucket(contextWith(12))).toBe('fresco|poolna');
    expect(contextBucket(contextWith())).toBe('sin_datos|poolna');
  });

  it('incluye la longitud de piscina cuando el caller la conoce', () => {
    expect(contextBucket(contextWith(0), 25)).toBe('neutro|pool25');
    expect(contextBucket(contextWith(0), 50)).toBe('neutro|pool50');
  });

  it('límites exactos de tramo (−20, −6, 5) según el spec', () => {
    expect(contextBucket(contextWith(-20))).toBe('fatigado|poolna');
    expect(contextBucket(contextWith(-6))).toBe('fatigado|poolna');
    expect(contextBucket(contextWith(-5))).toBe('neutro|poolna');
    expect(contextBucket(contextWith(5))).toBe('neutro|poolna');
    expect(contextBucket(contextWith(6))).toBe('fresco|poolna');
  });
});
