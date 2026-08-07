'use client';

// CMP-R012.C001-EDITOR-BlockCard — tarjeta de un bloque de la sesión.
// Patrón:
//   1. Header (checkbox + label + acciones) clicable para expand/collapse.
//   2. Body opcional con el árbol de nodos (o detail · steps · groups en los bloques viejos).
// Tokens-only.

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { SessionBlock, V6ExerciseNode } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import { RepeatRail } from '@/shared/session-format';
import { defaultSportColor } from '@/shared/sports-catalog';
import * as Popover from '@radix-ui/react-popover';
import { ChevronDown, Copy, GripVertical, MoreHorizontal, Trash2 } from 'lucide-react';
import { useMemo } from 'react';
import { BlockHeaderRow, SessionBlockTree } from './session-block-tree';
import { StructureSummary } from './session-structure-summary';

/** Intensidad del carril por tipo de bloque: el principal es el que más pesa. */
export const KIND_OPACITY: Record<SessionBlock['kind'], number> = {
  warmup: 0.45,
  mainset: 1,
  block: 0.8,
  cooldown: 0.45,
  rest: 0.25,
  notes: 1,
};

const KIND_LABEL: Record<SessionBlock['kind'], string> = {
  warmup: 'Calentamiento',
  mainset: 'Bloque principal',
  block: 'Bloques',
  cooldown: 'Vuelta a la calma',
  rest: 'Descanso',
  notes: 'Resumen',
};

interface Props {
  block: SessionBlock;
  index: number;
  total: number;
}

export function SessionBlockCard({ block, index, total }: Props) {
  const toggleExpanded = useSessionEditorStore((s) => s.toggleBlockExpanded);
  const toggleSelected = useSessionEditorStore((s) => s.toggleBlockSelected);
  const remove = useSessionEditorStore((s) => s.removeBlock);
  const move = useSessionEditorStore((s) => s.moveBlock);
  const duplicate = useSessionEditorStore((s) => s.duplicateBlock);
  // El carril de los subnodos lleva el color del DEPORTE (natación = azul), no el
  // acento de marca. `SessionBlockTree` traía `var(--color-primary)` por defecto y
  // nadie le pasaba nada: por eso toda la estructura salía lima.
  const sportColor = useSessionEditorStore((s) => defaultSportColor(s.draft.sportId));

  // El primer nodo top-level se promueve a la cabecera con sus chips editables; sus
  // children + el resto de top-level van al cuerpo. NO es un reparto cosmético: las
  // variaciones ("1º-4º | Estilos | Z1") solo se pintan como filas propias si llegan
  // al cuerpo. Metiendo el árbol entero al cuerpo, el padre se las come y salen mudas.
  const headerNode: V6ExerciseNode | null = block.nodes?.[0] ?? null;
  const bodyNodes = useMemo<ReadonlyArray<V6ExerciseNode>>(() => {
    if (!block.nodes || block.nodes.length === 0) return [];
    const [first, ...rest] = block.nodes;
    return [...(first?.children ?? []), ...rest];
  }, [block.nodes]);
  const allNodes = useMemo<ReadonlyArray<V6ExerciseNode>>(() => block.nodes ?? [], [block.nodes]);
  const hasNodes = allNodes.length > 0;

  /**
   * La repetición del BLOQUE. Desplegado se pinta como carril VERTICAL a la izquierda del
   * cuerpo, que es donde la pone el Figma 19520-16: la banda con el `2x` y su `d./3'`
   * abraza todo lo que se repite, así se ve de un vistazo QUÉ abarca la repetición.
   *
   * En la cabecera, en línea, no abarcaba nada — era un chip suelto al lado del volumen y
   * no había forma de saber si el `3x` multiplicaba una serie o las cinco de debajo.
   */
  /**
   * Con la repetición movida al carril, un nodo que SÓLO tenía multiplicador y descanso
   * deja la cabecera vacía: quedaba una barra con la casilla y el total, sin decir de qué
   * bloque es. En ese caso manda el nombre del bloque.
   */
  const headerMudo = Boolean(
    headerNode && !headerNode.volume && !headerNode.text && !headerNode.zone,
  );

  const blockRepeat =
    headerNode && (headerNode.multiplier || headerNode.rest)
      ? {
          repeatLabel: headerNode.multiplier?.toLowerCase(),
          restLabel: headerNode.rest
            ? `${headerNode.rest.mode}./${headerNode.rest.value}`
            : undefined,
        }
      : null;

  return (
    <article
      data-component-id="CMP-R012.C001-EDITOR-BlockCard"
      data-block-kind={block.kind}
      aria-expanded={block.expanded}
      className={cn(
        'group/block relative overflow-hidden rounded-[var(--radius-lg)] border bg-[color:var(--color-surface)] transition-[border-color,box-shadow,transform] duration-200',
        block.selected
          ? 'border-[color:var(--color-primary)] shadow-[0_0_0_3px_color-mix(in_oklch,var(--color-primary)_15%,transparent)]'
          : 'border-[color:var(--color-border)] shadow-[var(--shadow-sm)] hover:border-[color:var(--color-text-faint)] hover:shadow-[var(--shadow-md)]',
      )}
    >
      {/* Cabecera del bloque */}
      <div className="relative flex items-center gap-2 px-3 py-1.5">
        {/* Drag handle */}
        <span
          aria-hidden
          className="cursor-grab text-[color:var(--color-text-faint)] opacity-0 transition-opacity group-hover/block:opacity-100"
        >
          <GripVertical className="h-4 w-4" />
        </span>

        {/* Checkbox */}
        <input
          type="checkbox"
          checked={block.selected}
          onChange={() => toggleSelected(block.id)}
          aria-label={`Seleccionar bloque ${KIND_LABEL[block.kind]}`}
          className="h-4 w-4 shrink-0 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] accent-[color:var(--color-primary)]"
        />

        {/* CONTRAÍDO: resumen de una línea — es lo único visible, tiene que decirlo todo.
            EXPANDIDO: los chips editables del nodo raíz; el cuerpo enseña sus hijos. */}
        {hasNodes && !block.expanded ? (
          <button
            type="button"
            onClick={() => toggleExpanded(block.id)}
            aria-controls={`block-body-${block.id}`}
            className="flex min-w-0 flex-1 items-center overflow-hidden text-left outline-none"
          >
            <StructureSummary
              nodes={allNodes}
              rail={
                headerNode?.multiplier || headerNode?.rest
                  ? {
                      repeatLabel: headerNode.multiplier?.replace(/x$/i, '×'),
                      restLabel: headerNode.rest
                        ? `${headerNode.rest.mode}./${headerNode.rest.value}`
                        : undefined,
                    }
                  : null
              }
              sportColor={sportColor}
              className="overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            />
          </button>
        ) : headerNode && !headerMudo ? (
          <BlockHeaderRow blockId={block.id} node={headerNode} hideRepeat={Boolean(blockRepeat)} />
        ) : (
          <button
            type="button"
            onClick={() => toggleExpanded(block.id)}
            className="flex flex-1 items-center justify-between gap-2 truncate text-left text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)] outline-none focus-visible:text-[color:var(--color-text-strong)]"
            aria-controls={`block-body-${block.id}`}
          >
            <span className="truncate">{block.label}</span>
            <span className="flex items-center gap-1.5 text-xs font-medium text-[color:var(--color-text-muted)]">
              {block.duration_min != null && <>{block.duration_min}'</>}
              {block.intensity && (
                <span className="rounded-full bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 text-xs text-[color:var(--color-text)]">
                  {block.intensity}
                </span>
              )}
            </span>
          </button>
        )}

        {/* Menú acciones */}
        <Popover.Root>
          <Popover.Trigger
            aria-label="Acciones del bloque"
            className="flex h-7 w-7 items-center justify-center rounded-full text-[color:var(--color-text-muted)] outline-none transition-[transform,background-color,color] duration-150 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:bg-[color:var(--color-primary-soft)] focus-visible:text-[color:var(--color-text-strong)] active:scale-[0.92] data-[state=open]:bg-[color:var(--color-primary-soft)] data-[state=open]:text-[color:var(--color-text-strong)]"
          >
            <MoreHorizontal className="h-4 w-4" aria-hidden />
          </Popover.Trigger>
          <Popover.Portal>
            <Popover.Content
              align="end"
              sideOffset={4}
              className="z-50 min-w-[180px] overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
            >
              <button
                type="button"
                onClick={() => duplicate(block.id)}
                className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden />
                Duplicar
              </button>
              <button
                type="button"
                disabled={index === 0}
                onClick={() => move(block.id, -1)}
                className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                ↑ Mover arriba
              </button>
              <button
                type="button"
                disabled={index === total - 1}
                onClick={() => move(block.id, 1)}
                className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)] disabled:cursor-not-allowed disabled:opacity-50"
              >
                ↓ Mover abajo
              </button>
              <div className="my-1 h-px bg-[color:var(--color-border)]" />
              <button
                type="button"
                onClick={() => remove(block.id)}
                className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-danger)] hover:bg-[color:var(--color-danger)]/10"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden />
                Eliminar
              </button>
            </Popover.Content>
          </Popover.Portal>
        </Popover.Root>

        {/* Toggle expand */}
        <button
          type="button"
          onClick={() => toggleExpanded(block.id)}
          aria-label={block.expanded ? 'Contraer bloque' : 'Expandir bloque'}
          className="flex h-7 w-7 items-center justify-center rounded-full text-[color:var(--color-text-muted)] outline-none transition-[transform,background-color,color] duration-150 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:bg-[color:var(--color-primary-soft)] focus-visible:text-[color:var(--color-text-strong)] active:scale-[0.92]"
        >
          <ChevronDown
            className={cn(
              'h-4 w-4 transition-transform duration-200',
              block.expanded && 'rotate-180',
            )}
            aria-hidden
          />
        </button>
      </div>

      {/* Body */}
      {block.expanded && (
        <div
          id={`block-body-${block.id}`}
          // Sin marco ni fondo propios: la TARJETA es el bloque. El cuerpo llevaba borde
          // superior, un gris al 40 % y 16 px de aire, así que dentro del recuadro de la
          // tarjeta aparecía un segundo recuadro con el mismo contenido — el doble marco
          // que se ve en el Figma 19520-16 que NO existe: allí la caja del bloque es una,
          // y dentro van directamente las filas.
        >
          {bodyNodes.length > 0 &&
            (blockRepeat ? (
              // El carril arranca en el borde mismo de la tarjeta, sin caja intermedia.
              <div className="flex items-stretch border-t border-[color:var(--color-border)]">
                <RepeatRail block={blockRepeat} sportColor={sportColor} depth={0} />
                <div className="min-w-0 flex-1 p-1.5">
                  <SessionBlockTree
                    blockId={block.id}
                    nodes={bodyNodes}
                    sportColor={sportColor}
                    depthOffset={1}
                  />
                </div>
              </div>
            ) : (
              <div className="border-t border-[color:var(--color-border)] p-1.5">
                <SessionBlockTree blockId={block.id} nodes={bodyNodes} sportColor={sportColor} />
              </div>
            ))}

          {!block.nodes && block.detail && (
            <p className="text-xs text-[color:var(--color-text)] leading-relaxed font-mono">
              {block.detail}
            </p>
          )}

          {!block.nodes && block.steps && block.steps.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1.5 font-mono text-xs text-[color:var(--color-text)]">
              {block.steps.map((step) => (
                <li key={step.id} className="flex gap-2">
                  <span className="text-[color:var(--color-text-strong)]">→</span>
                  <span className="flex-1 leading-relaxed">{step.label}</span>
                  {step.meta && (
                    <span className="text-[color:var(--color-text-muted)]">{step.meta}</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          {!block.nodes && block.groups && block.groups.length > 0 && (
            <div className="mt-2 grid gap-2 md:grid-cols-3">
              {block.groups.map((group) => (
                <div
                  key={group.id}
                  className="rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-2.5"
                >
                  <div className="mb-1.5 flex items-center justify-between text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-text-strong)]">
                    {group.label}
                    <span className="rounded-full bg-[color:var(--color-primary-soft)] px-1.5 py-0.5 text-3xs font-bold">
                      {group.steps.length}
                    </span>
                  </div>
                  <ul className="flex flex-col gap-1 font-mono text-xs text-[color:var(--color-text)] leading-snug">
                    {group.steps.map((s) => (
                      <li key={s.id} className="flex gap-1.5">
                        <span className="text-[color:var(--color-text-faint)]">▸</span>
                        <span>{s.label}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
