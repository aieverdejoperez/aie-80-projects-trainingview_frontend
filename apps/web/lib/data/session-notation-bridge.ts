import type { BreakdownLine, NotationBlock, NotationItem, NotationSession } from '@tv/notation';
import type { SessionBlock, V6ExerciseNode, V6Level } from './session-editor-types';

/**
 * Convierte un AST de notación v3.2 en el árbol V6 del editor de sesiones.
 */
export function bridgeNotationToV6(session: NotationSession): SessionBlock[] {
  const blocks: SessionBlock[] = [];

  if (session.blocks) {
    session.blocks.forEach((b, idx) => {
      blocks.push(createBlock(`Bloque ${idx + 1}`, b.items));
    });
  }

  return blocks;
}

function createBlock(title: string, items: NotationItem[]): SessionBlock {
  return {
    id: crypto.randomUUID(),
    kind: 'block',
    label: title,
    nodes: items.map((item) => mapNotationItem(item, 1)),
    expanded: true,
    selected: false,
  };
}

function clampLevel(n: number): V6Level {
  return Math.min(Math.max(n, 1), 5) as V6Level;
}

function mapNotationItem(item: NotationItem, level: number): V6ExerciseNode {
  const safeLevel = clampLevel(level);

  if (item.type === 'container') {
    return {
      id: crypto.randomUUID(),
      level: safeLevel,
      kind: 'info',
      prefix: 'Patrón',
      text: `${item.multiplier}x`,
      children: item.items.map((child) => mapNotationItem(child, level + 1)),
    };
  }
  // ExerciseLine
  const exerciseTypeMatch = item.exercise?.match(/Tec|Suave|Prog|Sprint/);
  const typeMatch = exerciseTypeMatch ? exerciseTypeMatch[0] : undefined;

  const node: V6ExerciseNode = {
    id: crypto.randomUUID(),
    level: safeLevel,
    kind: 'exercise',
    multiplier: item.multiplier > 1 ? `${item.multiplier}x` : undefined,
    volume: item.volume.raw,
    style: item.exercise,
    exerciseType: typeMatch as any,
    zone: item.intensity,
    material:
      item.materials && item.materials.length > 0 ? item.materials.map((m) => m.name) : undefined,
    rest: item.rest ? { mode: item.rest.mode, value: item.rest.raw } : undefined,
    pace: item.pace,
  };

  if (item.composition && item.composition.length > 0) {
    node.composition = item.composition.map((c) => ({
      volumeRaw: c.volumeRaw,
      exercise: c.exercise,
    }));
  }

  if (item.breakdown && item.breakdown.length > 0) {
    node.children = item.breakdown.map((brk) => mapBreakdownLine(brk, level + 1));
  }

  return node;
}

function mapBreakdownLine(brk: BreakdownLine, level: number): V6ExerciseNode {
  const safeLevel = clampLevel(level);

  const parts = [brk.range];

  let mid = '';
  if (brk.composition && brk.composition.length > 0) {
    mid = brk.composition.map((c) => `${c.volumeRaw} ${c.exercise}`).join('/');
  } else if (brk.exercise) {
    mid = brk.exercise;
  }
  if (mid) parts.push(mid);

  if (brk.intensity) parts.push(brk.intensity);
  if (brk.rest) parts.push(brk.rest.raw);
  if (brk.materials && brk.materials.length > 0) {
    parts.push(brk.materials.map((m) => m.name).join(' - '));
  }

  return {
    id: crypto.randomUUID(),
    level: safeLevel,
    kind: 'info',
    prefix: 'Variación',
    text: parts.join(' | '),
  };
}

/**
 * Invierte el proceso: de bloques V6 a AST de notación v3.2.
 */
export function bridgeV6ToNotation(blocks: SessionBlock[]): NotationSession {
  const notationBlocks: NotationBlock[] = blocks.map((b) => ({
    items: (b.nodes || []).map(mapV6NodeToNotation).filter((n) => n !== null) as NotationItem[],
  }));

  return { blocks: notationBlocks };
}

function mapV6NodeToNotation(node: V6ExerciseNode): NotationItem | null {
  if (node.kind === 'info' && node.prefix === 'Patrón') {
    const multiplierStr = (node.text || '').replace('x', '').trim();
    const multiplier = Number.parseInt(multiplierStr, 10) || 1;
    return {
      type: 'container',
      multiplier,
      items: (node.children || [])
        .map(mapV6NodeToNotation)
        .filter((n) => n !== null) as NotationItem[],
      rest: node.rest
        ? {
            mode: node.rest.mode as 'c' | 'd',
            raw: node.rest.value,
            seconds: 0,
          }
        : undefined,
    };
  }
  if (node.kind === 'exercise') {
    const multiplierStr = (node.multiplier || '').replace('x', '').trim();
    const multiplier = Number.parseInt(multiplierStr, 10) || 1;

    let exerciseName = node.style || '';
    if (node.exerciseType && exerciseName) {
      // Avoid duplicating type if it was already embedded
      if (!exerciseName.includes(node.exerciseType)) {
        exerciseName = `${node.exerciseType} ${exerciseName}`.trim();
      }
    }

    const item: NotationItem = {
      type: 'exercise',
      multiplier,
      volume: { raw: node.volume || '0', value: 0, unit: 'meters' },
      exercise: exerciseName || undefined,
      intensity: node.zone,
      rest: node.rest
        ? {
            mode: node.rest.mode as 'c' | 'd',
            raw: node.rest.value,
            seconds: 0,
          }
        : undefined,
      materials: (node.material || []).map((m) => ({ name: m })),
      pace: node.pace,
    };

    if (node.composition && node.composition.length > 0) {
      item.composition = node.composition.map((c) => ({
        volumeRaw: c.volumeRaw,
        exercise: c.exercise || '',
        volumeValue: 0,
        volumeUnit: 'meters',
      }));
    }

    if (node.children && node.children.length > 0) {
      const breakLines: BreakdownLine[] = [];
      for (const child of node.children) {
        if (child.kind === 'info' && child.prefix === 'Variación') {
          const brk = parseV6Breakdown(child.text || '');
          if (brk) breakLines.push(brk);
        }
      }
      if (breakLines.length > 0) item.breakdown = breakLines;
    }

    return item;
  }
  return null;
}

function parseV6Breakdown(text: string): BreakdownLine | null {
  const parts = text
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;

  const firstPart = parts[0];
  if (!firstPart) return null;
  const brk: BreakdownLine = { range: firstPart, from: 0, to: 0 };

  const rangeMatch = firstPart.match(/(\d+)(?:-(\d+))?/);
  if (rangeMatch) {
    brk.from = Number.parseInt(rangeMatch[1] || '1', 10);
    brk.to = Number.parseInt(rangeMatch[2] || rangeMatch[1] || '1', 10);
  }

  for (let i = 1; i < parts.length; i++) {
    const p = parts[i];
    if (!p) continue;
    // Muy heurístico para recuperar datos planos
    if (p.includes('d./') || p.includes('c./')) {
      const [m, r] = p.split('./');
      if (m && r) brk.rest = { mode: m as 'c' | 'd', raw: r, seconds: 0 };
    } else if (p.match(/^Z\d/i) || ['Suave', 'Máx'].includes(p)) {
      brk.intensity = p;
    } else if (p.match(/\d+m/)) {
      // Es una composición: "25m Sprint / 25m Suave"
      const segments = p.split('/').map((s) => s.trim());
      brk.composition = segments.map((seg) => {
        const segParts = seg.split(' ');
        const vol = segParts[0] || '0m';
        const ex = segParts.slice(1).join(' ');
        return {
          volumeRaw: vol,
          exercise: ex,
          volumeValue: 0,
          volumeUnit: 'meters',
        };
      });
    } else if (
      p.includes('-') ||
      ['Aletas', 'Tabla', 'Palas', 'Tubo', 'Pull', 'Gomas', 'Paracaídas'].some((mat) =>
        p.includes(mat),
      )
    ) {
      brk.materials = p.split('-').map((m) => ({ name: m.trim() }));
    } else {
      brk.exercise = p;
    }
  }

  return brk;
}
