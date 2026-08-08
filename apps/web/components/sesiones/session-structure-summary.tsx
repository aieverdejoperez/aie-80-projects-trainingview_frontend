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
  rest: string;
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
        rest: node.rest ? `${node.rest.mode}./${node.rest.value}` : '',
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
    .map((s) => [s.volume, s.zoneLabel, s.detail, s.rest].filter(Boolean).join(' '))
    .join(' + ');
}

/** Separador entre datos de un mismo tramo. Entre tramos va un "+". */
function Sep() {
  return (
    <span aria-hidden className="shrink-0 text-xs text-[color:var(--color-label)]/50">
      |
    </span>
  );
}

export function StructureSummary({
  nodes,
  rail,
  sportColor,
  className,
}: {
  nodes: ReadonlyArray<V6ExerciseNode>;
  /**
   * Repetición y descanso que envuelven a TODO el tramo. Al plegar un bloque de
   * "3× (4×100m + 50m)" sin esto, la línea decía 450 m donde hay 1.350: no es un
   * adorno, es la diferencia entre leer bien la sesión y leerla mal.
   */
  rail?: { repeatLabel?: string; restLabel?: string } | null;
  sportColor?: string;
  className?: string;
}) {
  const segments = toSegments(nodes);
  if (segments.length === 0) return null;

  return (
    <span className={cn('flex min-w-0 items-center gap-1.5', className)}>
      {(rail?.repeatLabel || rail?.restLabel) && (
        <span
          className="flex shrink-0 items-center gap-1.5 self-stretch rounded-[var(--radius-sm)] px-2"
          style={{
            backgroundColor: sportColor
              ? `color-mix(in oklch, ${sportColor} 16%, transparent)`
              : 'var(--color-surface-inset)',
          }}
        >
          {rail.repeatLabel && (
            <span className="shrink-0 rounded-[5px] bg-[color:var(--color-text-strong)] px-2 text-[11px] font-black leading-4 text-[color:var(--color-surface)]">
              {rail.repeatLabel}
            </span>
          )}
          {rail.restLabel && (
            <span className="shrink-0 text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
              {rail.restLabel}
            </span>
          )}
        </span>
      )}
      {segments.map((seg, i) => (
        <span key={seg.key} className="flex shrink-0 items-center gap-1.5">
          {/* Mismos cuerpos que la línea expandida: el bloque contraído y el desplegado
              dicen lo mismo, así que no pueden decirlo en dos tamaños distintos. */}
          {i > 0 && <span className="text-xs text-[color:var(--color-label)]">+</span>}
          <span className="text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
            {seg.volume}
          </span>
          {seg.zone && (
            <span
              className="flex h-4 shrink-0 items-center rounded-[5px] px-2 text-[11px] font-black leading-none text-[color:var(--color-text-strong)]"
              style={{ backgroundColor: `var(--color-zone-${seg.zone})` }}
            >
              {seg.zoneLabel}
            </span>
          )}
          {seg.detail && (
            <>
              <Sep />
              <span className="text-xs font-medium text-[color:var(--color-text-muted)]">
                {seg.detail}
              </span>
            </>
          )}
          {seg.rest && (
            <>
              <Sep />
              {/* El descanso, con el mismo peso que la cantidad: es lo que distingue
                  una serie aeróbica de una de calidad. */}
              <span className="text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
                {seg.rest}
              </span>
            </>
          )}
        </span>
      ))}
    </span>
  );
}
