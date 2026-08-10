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
import { zoneDistribution } from '@/lib/data/session-zones';
import { defaultSportColor } from '@/shared/sports-catalog';
import { useMemo } from 'react';
import { StructureSummary, summaryText } from './session-structure-summary';

export function SessionZoneBar() {
  const blocks = useSessionEditorStore((s) => s.draft.blocks);
  // El carril de un grupo va teñido con el color del DEPORTE, igual que en la Biblioteca y
  // que en el árbol desplegado. Sin esto salía lima, que es el acento de marca y no un dato.
  const sportColor = useSessionEditorStore((s) => defaultSportColor(s.draft.sportId));

  const { nodes, metres, shares, unzoned } = useMemo(() => {
    const nodes = blocks.flatMap((b) => (b.nodes ?? []) as ReadonlyArray<V6ExerciseNode>);
    // El total sale de `computeTotalMeters`, la MISMA función que pinta los chips
    // "= 1.35km" de cada bloque. Con una copia local aquí daba otro número.
    const metres = nodes.reduce((acc, node) => acc + computeTotalMeters(node), 0);
    // Y el reparto de zonas sale de los NODOS, no de un `intensity` por bloque escrito a
    // mano: ese decía "Z2" de un bloque con series en Z1, Z2 y Z3, y desaparecía entero en
    // cuanto el fixture dejaba de traerlo.
    const { shares, unzoned } = zoneDistribution(nodes);
    return { nodes, metres, shares, unzoned };
  }, [blocks]);

  const summary = summaryText(nodes);
  if (!summary) return null;

  return (
    <div data-component-id="CMP-R012.C001-EDITOR-ZoneBar" className="flex shrink-0 flex-col">
      <div
        role="img"
        aria-label={`Resumen de la estructura: ${summary}. Total ${formatMeters(metres)}`}
        // `min-h` y no `h`: la tira ENVUELVE. Con alto fijo de 34 px y `overflow-x-auto` con
        // la barra oculta, la estructura de la sesión se cortaba a media palabra —terminaba
        // literalmente en "Su"— y el resto quedaba tras un scroll invisible e inalcanzable
        // con teclado. Aquí no sobra nada que recortar: es LA sesión.
        className="flex min-h-[34px] items-center gap-3 px-1 py-1"
      >
        <StructureSummary nodes={nodes} sportColor={sportColor} className="flex-1" />

        <span className="shrink-0 text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
          {formatMeters(metres)}
        </span>
      </div>

      {/* Reparto de volumen por zona. Sin etiquetas dentro: a 4px no caben y el texto ya
          está arriba; el detalle va en el title de cada tramo.

          El tramo GRIS es el volumen sin zona declarada, y se pinta a propósito: repartirlo
          entre las zonas conocidas sería inventar, y esconderlo dejaría una barra llena de
          color que hace creer que la sesión está planificada cuando no lo está. */}
      {metres > 0 && (
        <div
          className="flex h-1 w-full bg-[color:var(--color-surface-muted)]"
          role="img"
          aria-label={`Volumen por zona: ${shares
            .map((s) => `Z${s.zone} ${formatMeters(s.metres)}`)
            .join(' · ')}${unzoned > 0 ? ` · sin zona ${formatMeters(unzoned)}` : ''}`}
        >
          {shares.map(({ zone, metres: m }) => (
            <span
              key={zone}
              title={`Z${zone} · ${formatMeters(m)}`}
              style={{
                backgroundColor: `var(--color-zone-${zone})`,
                width: `${(m / metres) * 100}%`,
              }}
            />
          ))}
          {unzoned > 0 && (
            <span
              title={`Sin zona · ${formatMeters(unzoned)}`}
              style={{
                backgroundColor: 'var(--color-border)',
                width: `${(unzoned / metres) * 100}%`,
              }}
            />
          )}
        </div>
      )}
    </div>
  );
}
