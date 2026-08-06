'use client';

// Resumen lineal de una estructura de sesión — FUENTE ÚNICA.
//
// Se lee "volumen · zona · estilo" unido por "+", igual que el árbol de bloques:
//
//   800m Z1 + 12×100m Z2 Crol + 50m Z1 + 200m Z1 Suave
//
// Lo usan DOS sitios y por eso vive aquí y no dentro de uno de ellos:
//   · la tira de cabecera del panel (SessionZoneBar), y
//   · la cabecera de un bloque CONTRAÍDO, que si no no enseñaría nada.
// Cuando el bloque está expandido no se pinta: el cuerpo ya lo dice, y repetirlo
// arriba es ruido (regla de "cada dato en un único sitio").

import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';

/** "Z3", "z3b", "Z2-Z4" → 3 / 2. Cualquier otra cosa → null. */
export function zoneNumber(zone: string | undefined): number | null {
  const digits = String(zone ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const value = Number(digits[0]);
  return value >= 1 && value <= 5 ? value : null;
}

interface Segment {
  key: string;
  volume: string;
  zone: number | null;
  zoneLabel: string;
  detail: string;
}

/** Aplana a segmentos legibles los nodos que tienen volumen propio. */
export function toSegments(nodes: ReadonlyArray<V6ExerciseNode>, prefix = ''): Segment[] {
  const out: Segment[] = [];
  for (const node of nodes) {
    if (node.volume) {
      const detail = [node.style, node.exerciseType, ...(node.material ?? [])]
        .filter(Boolean)
        .join(' · ');
      out.push({
        key: `${prefix}${node.id}`,
        volume: node.multiplier
          ? `${node.multiplier.replace(/x$/i, '×')}${node.volume}`
          : node.volume,
        zone: zoneNumber(node.zone),
        zoneLabel: node.zone ?? '',
        detail,
      });
    } else if (node.children?.length) {
      out.push(...toSegments(node.children, `${prefix}${node.id}-`));
    }
  }
  return out;
}

/** Texto plano del resumen, para `aria-label` y tooltips. */
export function summaryText(nodes: ReadonlyArray<V6ExerciseNode>): string {
  return toSegments(nodes)
    .map((s) => [s.volume, s.zoneLabel, s.detail].filter(Boolean).join(' '))
    .join(' + ');
}

export function StructureSummary({
  nodes,
  className,
}: {
  nodes: ReadonlyArray<V6ExerciseNode>;
  className?: string;
}) {
  const segments = toSegments(nodes);
  if (segments.length === 0) return null;

  return (
    <span className={cn('flex min-w-0 items-center gap-1.5', className)}>
      {segments.map((seg, i) => (
        <span key={seg.key} className="flex shrink-0 items-center gap-1.5">
          {i > 0 && <span className="text-2xs text-[color:var(--color-label)]">+</span>}
          <span className="text-xs font-black text-[color:var(--color-text-strong)]">
            {seg.volume}
          </span>
          {seg.zone && (
            <span
              className="rounded-[var(--radius-sm)] px-1.5 text-2xs font-black leading-[15px] text-[color:var(--color-text-strong)]"
              style={{ backgroundColor: `var(--color-zone-${seg.zone})` }}
            >
              {seg.zoneLabel}
            </span>
          )}
          {seg.detail && (
            <span className="text-2xs font-medium text-[color:var(--color-text-muted)]">
              {seg.detail}
            </span>
          )}
        </span>
      ))}
    </span>
  );
}
