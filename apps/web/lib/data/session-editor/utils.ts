import type { BlockKind, SessionDraft, V6ExerciseNode } from '../session-editor-types';

export function withDirty<S extends { draft: SessionDraft }>(
  s: S,
  patch: Partial<SessionDraft>,
): S {
  return { ...s, draft: { ...s.draft, ...patch, dirty: true } };
}

let idSeq = 0;
export function nextId(prefix: string): string {
  idSeq += 1;
  return `${prefix}-${idSeq}`;
}

export function cloneNode(node: V6ExerciseNode): V6ExerciseNode {
  return {
    ...node,
    id: nextId('n'),
    material: node.material ? [...node.material] : undefined,
    rest: node.rest ? { ...node.rest } : undefined,
    children: node.children?.map(cloneNode),
  };
}

export function clampLevel(n: number): V6ExerciseNode['level'] {
  return Math.min(Math.max(n, 1), 5) as V6ExerciseNode['level'];
}

export function nowHHmm(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const BLOCK_KIND_LABEL: Record<BlockKind, string> = {
  warmup: 'Calentamiento',
  mainset: 'Bloque principal',
  block: 'Serie repetida',
  cooldown: 'Vuelta a la calma',
  rest: 'Descanso',
  notes: 'Nota',
};
