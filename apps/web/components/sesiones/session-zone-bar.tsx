'use client';

// CMP-R012.C001-EDITOR-ZoneBar — tira-resumen de la estructura (Figma 19524:5).
//
// Antes esto era una barra apilada de porcentajes por zona ("Z1 25% · Z2 30% …").
// El diseño no pide eso: pide leer la sesión de un vistazo, en una línea, con la
// MISMA gramática que usa el árbol de bloques —volumen · zona · estilo— separada
// por "+", y el volumen total al final:
//
//   ⠿ [2x] d./3' │ 4×100m [Z2] Pull-Palas │ d./20" + 100m [Z1] Suave + 300m [Z2] Esp. │ 2.600 m
//
// Una barra de porcentajes obliga a traducir "44 %" a algo entrenable; esto ya lo
// está. Todo sale del draft real: sin nodos no se pinta nada, no se inventa.

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { computeTotalMeters, formatMeters } from '@/lib/data/session-volume';
import { defaultSportColor } from '@/shared/sports-catalog';
import { ChevronDown, GripVertical } from 'lucide-react';
import { useMemo } from 'react';

/** "Z3", "z3b", "Z2-Z4" → 3 / 2. Cualquier otra cosa → null. */
function zoneNumber(zone: string | undefined): number | null {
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

/** Aplana los nodos con volumen a segmentos legibles de la tira. */
function toSegments(nodes: ReadonlyArray<V6ExerciseNode>, prefix = ''): Segment[] {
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

export function SessionZoneBar() {
  const blocks = useSessionEditorStore((s) => s.draft.blocks);
  const sportColor = useSessionEditorStore((s) => defaultSportColor(s.draft.sportId));

  const { segments, metres } = useMemo(() => {
    const nodes = blocks.flatMap((b) => (b.nodes ?? []) as ReadonlyArray<V6ExerciseNode>);
    // El total sale de `computeTotalMeters`, la MISMA función que pinta los chips
    // "= 1.35km" de cada bloque. Antes había una copia aquí y daba otro número.
    const metres = nodes.reduce((acc, node) => acc + computeTotalMeters(node), 0);
    return { segments: toSegments(nodes), metres };
  }, [blocks]);

  if (segments.length === 0) return null;

  const aria = segments
    .map((s) => [s.volume, s.zoneLabel, s.detail].filter(Boolean).join(' '))
    .join(' + ');

  return (
    <div
      data-component-id="CMP-R012.C001-EDITOR-ZoneBar"
      role="img"
      aria-label={`Resumen de la estructura: ${aria}. Total ${formatMeters(metres)}`}
      className="flex h-[34px] shrink-0 items-center gap-2 overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pr-2.5"
    >
      {/* Carril del color del DEPORTE, igual que en el árbol de bloques. */}
      <span
        className="flex h-full shrink-0 items-center px-2"
        style={{ backgroundColor: `color-mix(in oklch, ${sportColor} 16%, transparent)` }}
        aria-hidden
      >
        <GripVertical className="h-3.5 w-3.5 text-[color:var(--color-text-faint)]" />
      </span>

      <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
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
      </div>

      <span className="shrink-0 text-xs font-black text-[color:var(--color-text-strong)]">
        {formatMeters(metres)}
      </span>
      <ChevronDown
        className="h-3.5 w-3.5 shrink-0 text-[color:var(--color-text-muted)]"
        aria-hidden
      />
    </div>
  );
}
