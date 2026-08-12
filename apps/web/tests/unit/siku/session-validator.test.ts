import type { SessionBlock, V6ExerciseNode } from '@tv/siku/schemas';
import { validateSessionBlocks } from '@tv/siku/tools';
import { describe, expect, it } from 'vitest';

function block(overrides: Partial<SessionBlock> & Pick<SessionBlock, 'id'>): SessionBlock {
  return {
    kind: 'mainset',
    label: 'Bloque',
    ...overrides,
  };
}

function exerciseNode(
  overrides: Partial<V6ExerciseNode> & Pick<V6ExerciseNode, 'id'>,
): V6ExerciseNode {
  return {
    level: 4,
    kind: 'exercise',
    ...overrides,
  };
}

describe('validateSessionBlocks — regla 1: coherencia material-estilo', () => {
  it('marca error cuando PB se combina con Mariposa', () => {
    const blocks = [
      block({
        id: 'b1',
        nodes: [
          exerciseNode({
            id: 'n1',
            style: 'Mariposa',
            material: ['PB'],
            volume: '100m',
          }),
        ],
      }),
    ];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(result.validations).toContainEqual(
      expect.objectContaining({
        node_id: 'n1',
        code: 'MATERIAL_STYLE_INCOMPATIBLE',
        severity: 'error',
      }),
    );
    expect(result.is_compilable).toBe(false);
  });

  it('no marca error cuando el material es compatible con el estilo', () => {
    const blocks = [
      block({
        id: 'b1',
        nodes: [
          exerciseNode({
            id: 'n1',
            style: 'Mariposa',
            material: ['Pal'],
            volume: '100m',
          }),
        ],
      }),
    ];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(result.validations.filter((v) => v.code === 'MATERIAL_STYLE_INCOMPATIBLE')).toHaveLength(
      0,
    );
    expect(result.is_compilable).toBe(true);
  });
});

describe('validateSessionBlocks — regla 2: equilibrio asimétrico', () => {
  it('avisa cuando un ejercicio unilateral no tiene contrapartida', () => {
    const blocks = [
      block({
        id: 'b1',
        nodes: [
          exerciseNode({
            id: 'n1',
            text: 'Brazo derecho, 4x25m',
            volume: '100m',
          }),
        ],
      }),
    ];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(result.validations).toContainEqual(
      expect.objectContaining({
        node_id: 'n1',
        code: 'UNILATERAL_WITHOUT_COUNTERPART',
      }),
    );
  });

  it('no avisa cuando ambos lados están presentes como hermanos', () => {
    const blocks = [
      block({
        id: 'b1',
        nodes: [
          exerciseNode({
            id: 'n1',
            text: 'Brazo derecho, 4x25m',
            volume: '100m',
          }),
          exerciseNode({
            id: 'n2',
            text: 'Brazo izquierdo, 4x25m',
            volume: '100m',
          }),
        ],
      }),
    ];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(
      result.validations.filter((v) => v.code === 'UNILATERAL_WITHOUT_COUNTERPART'),
    ).toHaveLength(0);
  });
});

describe('validateSessionBlocks — regla 3: volumen Z5 > 15%', () => {
  it('avisa cuando Z5 supera el 15% del volumen total', () => {
    const blocks = [
      block({ id: 'b1', duration_min: 80, intensity: 'Z2' }),
      block({ id: 'b2', duration_min: 20, intensity: 'Z5' }),
    ];
    const result = validateSessionBlocks(blocks, 'running');
    expect(result.validations).toContainEqual(
      expect.objectContaining({ code: 'ZONE_Z5_VOLUME_OVER_15_PERCENT' }),
    );
  });

  it('no avisa cuando Z5 está dentro del 15%', () => {
    const blocks = [
      block({ id: 'b1', duration_min: 90, intensity: 'Z2' }),
      block({ id: 'b2', duration_min: 10, intensity: 'Z5' }),
    ];
    const result = validateSessionBlocks(blocks, 'running');
    expect(
      result.validations.filter((v) => v.code === 'ZONE_Z5_VOLUME_OVER_15_PERCENT'),
    ).toHaveLength(0);
  });
});

describe('validateSessionBlocks — regla 4: tiempo de ciclo insuficiente', () => {
  it('avisa cuando el ciclo no permite completar el largo', () => {
    const blocks = [
      block({
        id: 'b1',
        nodes: [
          exerciseNode({
            id: 'n1',
            volume: '100m',
            rest: { mode: 'c', value: "5''" },
          }),
        ],
      }),
    ];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(result.validations).toContainEqual(
      expect.objectContaining({
        node_id: 'n1',
        code: 'CYCLE_TIME_TOO_SHORT_FOR_LENGTH',
      }),
    );
  });

  it('no avisa cuando el ciclo da tiempo de sobra', () => {
    const blocks = [
      block({
        id: 'b1',
        nodes: [
          exerciseNode({
            id: 'n1',
            volume: '100m',
            rest: { mode: 'c', value: "2'" },
          }),
        ],
      }),
    ];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(
      result.validations.filter((v) => v.code === 'CYCLE_TIME_TOO_SHORT_FOR_LENGTH'),
    ).toHaveLength(0);
  });
});

describe('validateSessionBlocks — regla 5: volumen vs patrón exacto', () => {
  it('marca error cuando el total no es múltiplo del patrón', () => {
    const blocks = [
      block({
        id: 'b1',
        nodes: [
          exerciseNode({
            id: 'n1',
            kind: 'info',
            prefix: 'Patrón',
            volume: '700m',
            text: '(200m Crol/200m Esp/100m PB)',
          }),
        ],
      }),
    ];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(result.validations).toContainEqual(
      expect.objectContaining({
        node_id: 'n1',
        code: 'PATTERN_VOLUME_MISMATCH',
        severity: 'error',
      }),
    );
    expect(result.is_compilable).toBe(false);
  });

  it('no marca error cuando el total es múltiplo exacto del patrón', () => {
    const blocks = [
      block({
        id: 'b1',
        nodes: [
          exerciseNode({
            id: 'n1',
            kind: 'info',
            prefix: 'Patrón',
            volume: '1000m',
            text: '(200m Crol/200m Esp/100m PB)',
          }),
        ],
      }),
    ];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(result.validations.filter((v) => v.code === 'PATTERN_VOLUME_MISMATCH')).toHaveLength(0);
  });
});

describe('validateSessionBlocks — regla 6: compatibilidad piscina-distancia', () => {
  it('avisa cuando la distancia no es múltiplo de la piscina', () => {
    const blocks = [block({ id: 'b1', nodes: [exerciseNode({ id: 'n1', volume: '75m' })] })];
    const result = validateSessionBlocks(blocks, 'swimming', {
      poolLengthM: 50,
    });
    expect(result.validations).toContainEqual(
      expect.objectContaining({
        node_id: 'n1',
        code: 'POOL_LENGTH_INCOMPATIBLE_DISTANCE',
      }),
    );
  });

  it('no avisa cuando la distancia es múltiplo de la piscina (default 25m)', () => {
    const blocks = [block({ id: 'b1', nodes: [exerciseNode({ id: 'n1', volume: '75m' })] })];
    const result = validateSessionBlocks(blocks, 'swimming');
    expect(
      result.validations.filter((v) => v.code === 'POOL_LENGTH_INCOMPATIBLE_DISTANCE'),
    ).toHaveLength(0);
  });
});
