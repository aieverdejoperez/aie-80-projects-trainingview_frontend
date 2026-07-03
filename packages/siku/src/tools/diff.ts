// Id-based diff between two SessionBlock[] snapshots, for the diff modal (SIKU_SPEC.md
// §9.4) and `session.refine`'s `diff` output field. Deliberately simple (per-id compare,
// not a tree-edit-distance algorithm) — good enough to show the user what changed.

import type { IRDiff, SessionBlock, V6ExerciseNode } from '../schemas/session.schema';

const COMPARABLE_FIELDS: ReadonlyArray<keyof V6ExerciseNode> = [
  'multiplier',
  'volume',
  'style',
  'exerciseType',
  'zone',
  'material',
  'rest',
  'pace',
  'prefix',
  'text',
];

function indexNodesById(blocks: SessionBlock[]): Map<string, V6ExerciseNode> {
  const index = new Map<string, V6ExerciseNode>();
  const walk = (nodes: ReadonlyArray<V6ExerciseNode> | undefined) => {
    for (const node of nodes ?? []) {
      index.set(node.id, node);
      walk(node.children);
    }
  };
  for (const block of blocks) walk(block.nodes);
  return index;
}

function describeChange(before: V6ExerciseNode, after: V6ExerciseNode): string {
  const changes: string[] = [];
  for (const field of COMPARABLE_FIELDS) {
    const beforeValue = before[field];
    const afterValue = after[field];
    if (JSON.stringify(beforeValue) !== JSON.stringify(afterValue)) {
      const from = beforeValue === undefined ? '—' : JSON.stringify(beforeValue);
      const to = afterValue === undefined ? '—' : JSON.stringify(afterValue);
      changes.push(`${field}: ${from} → ${to}`);
    }
  }
  return changes.length > 0
    ? changes.join(', ')
    : 'Sin cambios detectables en los campos comparados';
}

export function diffBlocks(previous: SessionBlock[], next: SessionBlock[]): IRDiff[] {
  const previousIndex = indexNodesById(previous);
  const nextIndex = indexNodesById(next);
  const diffs: IRDiff[] = [];

  for (const [id, node] of nextIndex) {
    const before = previousIndex.get(id);
    if (!before) {
      diffs.push({ node_id: id, action: 'added', after: node, description: `Nodo añadido: ${id}` });
      continue;
    }
    if (JSON.stringify(before) !== JSON.stringify(node)) {
      diffs.push({
        node_id: id,
        action: 'modified',
        before,
        after: node,
        description: describeChange(before, node),
      });
    }
  }

  for (const [id, node] of previousIndex) {
    if (!nextIndex.has(id)) {
      diffs.push({
        node_id: id,
        action: 'removed',
        before: node,
        description: `Nodo eliminado: ${id}`,
      });
    }
  }

  return diffs;
}
