// Renders SessionBlock[] as SIKU V5 notation text (SIKU_SPEC.md §8.4, notation-v5.md
// KB). Used for the `notation_preview` field returned by `session.generate`/`refine` —
// a best-effort text rendering for the chat transcript, NOT the pixel-perfect UI
// renderer (that lives in the editor's own components and reads the same fields).

import type { SessionBlock, V6ExerciseNode } from '../schemas/session.schema';

const SYMBOL_BY_LEVEL: Record<number, string> = { 1: '•', 2: '◦', 3: '▪', 4: '–', 5: '›' };
const INDENT_UNIT = 2;

function renderExerciseLine(node: V6ExerciseNode): string {
  const cells: string[] = [];
  const head = [node.multiplier, node.volume].filter(Boolean).join(' ');
  if (head) cells.push(head);
  // Crol simple (sin mezcla) es el default silencioso — notation-v5.md §"Defaults que NO se imprimen".
  if (node.style && node.style.toLowerCase() !== 'crol') cells.push(node.style);
  if (node.exerciseType) cells.push(node.exerciseType);
  if (node.zone) cells.push(node.zone);
  if (node.material && node.material.length > 0) cells.push(node.material.join('+'));
  if (node.rest) cells.push(`${node.rest.mode}./${node.rest.value}`);
  if (node.pace) cells.push(`Ritmo: ${node.pace}`);
  return cells.join(' | ');
}

function renderInfoLine(node: V6ExerciseNode): string {
  const prefix = node.prefix ? `${node.prefix}: ` : '';
  return `${prefix}${node.text ?? ''}`.trim();
}

function renderNode(node: V6ExerciseNode): string {
  const symbol = SYMBOL_BY_LEVEL[node.level] ?? '•';
  const indent = ' '.repeat((node.level - 1) * INDENT_UNIT);
  const line = node.kind === 'info' ? renderInfoLine(node) : renderExerciseLine(node);
  const own = `${indent}${symbol} ${line}`.trimEnd();
  const children = (node.children ?? []).map(renderNode).join('\n');
  return children ? `${own}\n${children}` : own;
}

export function renderNotationPreview(blocks: SessionBlock[]): string {
  return blocks
    .map((block) => {
      const header = `• ${block.label}`;
      const body = (block.nodes ?? []).map(renderNode).join('\n');
      return body ? `${header}\n${body}` : header;
    })
    .join('\n\n');
}
