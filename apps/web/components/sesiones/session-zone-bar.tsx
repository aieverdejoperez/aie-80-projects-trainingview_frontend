'use client';

// CMP-R012.C001-EDITOR-ZoneBar — resumen de la estructura (Figma 19524:5).
//
// Dos filas que dicen cosas distintas y por eso van juntas:
//   1. El resumen LEGIBLE: "800m Z1 + 12×100m Z2 Crol + …" y el volumen total.
//      Es lo que un entrenador lee; un "44 %" hay que traducirlo, esto no.
//   2. Una línea de PROPORCIÓN de 4px con el reparto real de tiempo por zona.
//      Se había perdido al reescribir el bloque y es lo que deja ver de un vistazo
//      si la sesión es suave o dura, cosa que el texto por sí solo no transmite.
//
// No lleva chevron: no despliega nada. Un icono que sugiere una acción que no
// existe es peor que no ponerlo.

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { computeTotalMeters, formatMeters } from '@/lib/data/session-volume';
import { defaultSportColor } from '@/shared/sports-catalog';
import { GripVertical } from 'lucide-react';
import { useMemo } from 'react';
import { StructureSummary, summaryText, zoneNumber } from './session-structure-summary';

/** 14 → "14:00" · 12.67 → "12:40" (el diseño muestra mm:ss). */
function formatMinutes(minutes: number): string {
  const whole = Math.floor(minutes);
  const seconds = Math.round((minutes - whole) * 60);
  return `${whole}:${String(seconds).padStart(2, '0')}`;
}

export function SessionZoneBar() {
  const blocks = useSessionEditorStore((s) => s.draft.blocks);
  const sportColor = useSessionEditorStore((s) => defaultSportColor(s.draft.sportId));

  const { nodes, metres, zones, totalMinutes } = useMemo(() => {
    const nodes = blocks.flatMap((b) => (b.nodes ?? []) as ReadonlyArray<V6ExerciseNode>);
    // El total sale de `computeTotalMeters`, la MISMA función que pinta los chips
    // "= 1.35km" de cada bloque. Con una copia local aquí daba otro número.
    const metres = nodes.reduce((acc, node) => acc + computeTotalMeters(node), 0);

    const byZone = new Map<number, number>();
    for (const block of blocks) {
      const zone = zoneNumber(block.intensity);
      if (zone === null) continue;
      byZone.set(zone, (byZone.get(zone) ?? 0) + (block.duration_min ?? 0));
    }
    const zones = [...byZone.entries()]
      .filter(([, min]) => min > 0)
      .sort(([a], [b]) => a - b)
      .map(([zone, minutes]) => ({ zone, minutes }));

    return { nodes, metres, zones, totalMinutes: zones.reduce((a, z) => a + z.minutes, 0) };
  }, [blocks]);

  const summary = summaryText(nodes);
  if (!summary) return null;

  return (
    <div
      data-component-id="CMP-R012.C001-EDITOR-ZoneBar"
      className="flex shrink-0 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]"
    >
      <div
        role="img"
        aria-label={`Resumen de la estructura: ${summary}. Total ${formatMeters(metres)}`}
        className="flex h-[34px] items-center gap-2 pr-2.5"
      >
        {/* Carril del color del DEPORTE, igual que en el árbol de bloques. */}
        <span
          className="flex h-full shrink-0 items-center px-2"
          style={{ backgroundColor: `color-mix(in oklch, ${sportColor} 16%, transparent)` }}
          aria-hidden
        >
          <GripVertical className="h-3.5 w-3.5 text-[color:var(--color-text-faint)]" />
        </span>

        <StructureSummary
          nodes={nodes}
          className="flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        />

        <span className="shrink-0 text-xs font-black text-[color:var(--color-text-strong)]">
          {formatMeters(metres)}
        </span>
      </div>

      {/* Reparto de tiempo por zona. Sin etiquetas dentro: a 4px no caben y el texto
          ya está arriba; el detalle va en el title de cada tramo. */}
      {totalMinutes > 0 && (
        <div
          className="flex h-1 w-full"
          role="img"
          aria-label={`Tiempo en zonas: ${zones
            .map((z) => `Z${z.zone} ${formatMinutes(z.minutes)}`)
            .join(' · ')}`}
        >
          {zones.map(({ zone, minutes }) => (
            <span
              key={zone}
              title={`Z${zone} · ${formatMinutes(minutes)}`}
              style={{
                backgroundColor: `var(--color-zone-${zone})`,
                width: `${(minutes / totalMinutes) * 100}%`,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
