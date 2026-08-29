'use client';

import { Icon } from '@/components/ui/icon';
// CMP-R012.C001-EDITOR-BlockCard — tarjeta de un bloque de la sesión.
// Patrón:
//   1. Header (checkbox + label + acciones) clicable para expand/collapse.
//   2. Body opcional con el árbol de nodos (o detail · steps · groups en los bloques viejos).
// Tokens-only.

import { resolveBlockRail } from '@/lib/data/session-block-rail';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { SessionBlock, V6ExerciseNode } from '@/lib/data/session-editor-types';
import { computeTotalMeters, formatMeters, parseMeters } from '@/lib/data/session-volume';
import { cn } from '@/lib/utils/cn';
import { RepeatRail, railTint } from '@/shared/session-format';
import { defaultSportColor } from '@/shared/sports-catalog';
import * as Popover from '@radix-ui/react-popover';
import {
  ArrowLeft,
  ChevronDown,
  Copy,
  GripVertical,
  MoreHorizontal,
  Pencil,
  Repeat2,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { KIND_PRESETS } from './session-block-kind-presets';
import {
  AddStepControl,
  BlockHeaderRow,
  NodeWorkSet,
  SessionBlockTree,
} from './session-block-tree';
import { SessionNodeCreateForm } from './session-node-create-form';
import { StructureSummary, splitVariantChildren, summaryText } from './session-structure-summary';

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
  /**
   * El bloque acaba de nacer del composer «Añadir bloque» y todavía está vacío: se le abre
   * solo el formulario del primer paso, para que un clic lleve DIRECTO a construir en vez
   * de dejar una caja vacía con otro botón dentro. Ver `AddBlockComposer` en
   * `session-structure-panel.tsx`.
   */
  autoStartStep?: boolean;
}

export function SessionBlockCard({ block, index, total, autoStartStep = false }: Props) {
  const toggleExpanded = useSessionEditorStore((s) => s.toggleBlockExpanded);
  const toggleSelected = useSessionEditorStore((s) => s.toggleBlockSelected);
  const remove = useSessionEditorStore((s) => s.removeBlock);
  const move = useSessionEditorStore((s) => s.moveBlock);
  const duplicate = useSessionEditorStore((s) => s.duplicateBlock);
  const rename = useSessionEditorStore((s) => s.renameBlock);
  const changeKind = useSessionEditorStore((s) => s.changeBlockKind);
  // El título nacía fijo del tipo ("Serie repetida", "Bloques"…) y no había forma de
  // ponerle el nombre real del entrenamiento. Edición inline, no un modal: es una tarjeta
  // de una lista larga y un modal por cada renombrado sería más fricción que el propio dato.
  const [renaming, setRenaming] = useState(false);
  // El menú de acciones tiene dos "páginas": la lista normal, y — solo si se pide — la
  // rejilla de tipos para "Cambiar tipo". Un Popover anidado dentro de otro Popover.Content
  // es frágil con Radix (el segundo roba el foco/cierre del primero); una sola ventana con
  // vista intercambiable es el mismo patrón que ya usa el composer, sin ese riesgo.
  const [menuView, setMenuView] = useState<'acciones' | 'tipo'>('acciones');
  // El PRIMER paso de un bloque sube a la cabecera de la tarjeta y ahí no tenía menú de fila:
  // se podía retocar dato a dato con sus popovers, pero no reabrirlo entero — y es el paso
  // que más se toca, porque es el que se escribe primero. Lo destapó la sonda de Playwright
  // al no encontrar ni un solo «Acciones del paso» en una sesión que sí tenía un paso escrito.
  const [editandoCabecera, setEditandoCabecera] = useState(false);
  // El carril de los subnodos lleva el color del DEPORTE (natación = azul), no el
  // acento de marca. `SessionBlockTree` traía `var(--color-primary)` por defecto y
  // nadie le pasaba nada: por eso toda la estructura salía lima.
  const sportId = useSessionEditorStore((s) => s.draft.sportId);
  const sportColor = defaultSportColor(sportId);

  /**
   * El primer nodo top-level se promueve a la cabecera con sus chips editables; su ESTRUCTURA
   * (los hijos que son trabajo aparte) + el resto de top-level van al cuerpo.
   *
   * Sus VARIACIONES, en cambio, NO bajan: cuelgan de su línea, que es justamente la que se
   * acaba de promover. Bajándolas también, las cuatro variaciones de un `12×100m` llegaban al
   * cuerpo como nodos de primer nivel, sin nada que dijera de quién eran, y el árbol —que sólo
   * puede agrupar lo que le llega agrupado— pintaba cuatro tarjetas hermanas, cada una con su
   * marco y su carril vacío. Un bloque partido en cuatro trozos.
   */
  const headerNode: V6ExerciseNode | null = block.nodes?.[0] ?? null;
  const { bodyNodes, tieneVariaciones } = useMemo(() => {
    const [first, ...rest] = block.nodes ?? [];
    if (!first)
      return {
        bodyNodes: [] as ReadonlyArray<V6ExerciseNode>,
        tieneVariaciones: false,
      };
    const { variants, blocks } = splitVariantChildren(first);
    return {
      bodyNodes: [...blocks, ...rest] as ReadonlyArray<V6ExerciseNode>,
      tieneVariaciones: variants.length > 0,
    };
  }, [block.nodes]);
  const allNodes = useMemo<ReadonlyArray<V6ExerciseNode>>(() => block.nodes ?? [], [block.nodes]);
  const hasNodes = allNodes.length > 0;
  // Sin esto, "+ Añadir rango" solo aparecía cuando YA había variaciones: el control que
  // crea la primera es el mismo que pinta las que ya existen (`NodeWorkSet`), así que un
  // nodo cabecera que repite pero todavía no tiene ninguna se quedaba sin forma de crear
  // la primera — huevo y gallina.
  const puedeAnadirRango = Boolean(headerNode?.multiplier);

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

  // El carril del bloque y lo que cuelga de él salen de `resolveBlockRail`: una regla,
  // una función pura y sus tests. La vista sólo pinta lo que le devuelve.
  const { rail, nodes: railNodes, hoisted } = resolveBlockRail(headerNode, bodyNodes);

  /** Con el bloque cerrado la cabecera ES la tarjeta: lleva el carril y el total. */
  const cerrada = hasNodes && !block.expanded;

  /**
   * Qué entra en el resumen del bloque MINIMIZADO, y por qué no es simplemente "todo".
   *
   * El bloque contraído se pinta como la fila cerrada de la Biblioteca: carril con la
   * repetición · contenido · total a la derecha. Para eso hay que repartir los nodos con la
   * MISMA regla que usa el bloque desplegado, o los dos estados dicen cosas distintas:
   *
   *  · Repetición IZADA de un hijo (`800m` con un `2x (200/100/100)` dentro): el volumen del
   *    raíz es el TOTAL del bloque, no un tramo más. Va a la derecha como total; si se
   *    pintara en línea, el resumen diría "800m + 2x(200+100+100)" y contaría el doble.
   *  · Repetición PROPIA del raíz (`12×100m`): su línea es contenido y va la primera, pero
   *    sin su `12x`, que ya está en el carril — dicho dos veces parecerían dos repeticiones.
   */
  const summaryNodes = useMemo<ReadonlyArray<V6ExerciseNode>>(() => {
    if (!headerNode || !rail) return allNodes;
    if (hoisted) return railNodes;
    return [{ ...headerNode, multiplier: undefined, rest: undefined }, ...allNodes.slice(1)];
  }, [headerNode, rail, hoisted, railNodes, allNodes]);

  // El total del bloque, que es lo que remata la fila cerrada en la Biblioteca. Sale de
  // `computeTotalMeters`, la misma función que pinta el "= 1.2km" de la cabecera abierta:
  // dos cuentas distintas para el mismo bloque acabarían dando dos números distintos.
  //
  // No se pinta cuando la propia línea YA lo dice: un bloque de "200m" sin repeticiones
  // saldría como "200m … 200m", el mismo dato dos veces en la misma fila. Es la misma regla
  // que aplica `BlockHeaderRow` a su chip de total.
  const totalBloque = headerNode ? computeTotalMeters(headerNode) : 0;
  const totalYaVisible =
    !hoisted && Boolean(headerNode?.volume) && totalBloque === parseMeters(headerNode?.volume);

  return (
    <article
      id={`block-card-${block.id}`}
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
      {/*
        Cabecera. CONTRAÍDA se lee como la tarjeta cerrada de la Biblioteca: el asa y el
        carril van A SANGRE contra el borde izquierdo y ocupan todo el alto (`items-stretch`,
        sin padding en la fila), no como un chip teñido flotando en medio de una fila con
        aire alrededor — que es lo que hacía que este bloque se viera distinto del de al lado
        enseñando exactamente el mismo dato.

        El asa y el carril son ADYACENTES a propósito: los dos van teñidos, así que juntos
        forman una sola banda continua. Con la casilla en medio quedaban dos manchas de
        color separadas por un hueco blanco.
      */}
      <div className="relative flex items-stretch">
        {/* Asa de arrastre, en su propia banda teñida. */}
        <span
          aria-hidden
          className="flex w-6 shrink-0 items-center justify-center self-stretch text-[color:var(--color-text-faint)]"
          style={cerrada ? { backgroundColor: railTint(sportColor, 0) } : undefined}
        >
          <GripVertical className="h-3.5 w-3.5 cursor-grab opacity-0 transition-opacity group-hover/block:opacity-100" />
        </span>

        {/* Carril del bloque: la repetición pegada al asa, formando una banda sola. */}
        {cerrada && rail && <RepeatRail block={rail} sportColor={sportColor} depth={0} dense />}

        {/* Checkbox */}
        <input
          type="checkbox"
          checked={block.selected}
          onChange={() => toggleSelected(block.id)}
          aria-label={`Seleccionar bloque ${KIND_LABEL[block.kind]}`}
          className="my-auto ml-2.5 h-4 w-4 shrink-0 rounded-[var(--radius-sm)] border border-[color:var(--color-border)] accent-[color:var(--color-primary)]"
        />

        {/* CONTRAÍDO: resumen de una línea — es lo único visible, tiene que decirlo todo.
            EXPANDIDO: los chips editables del nodo raíz; el cuerpo enseña sus hijos.
            RENOMBRANDO: gana a los dos — es una acción explícita del menú, no un estado
            que conviva con "ver el resumen" o "ver los chips". */}
        {renaming ? (
          <div className="flex min-w-0 flex-1 items-center py-1.5 pl-2.5 pr-1">
            <input
              type="text"
              defaultValue={block.label}
              aria-label="Nombre del bloque"
              onFocus={(e) => e.currentTarget.select()}
              onBlur={(e) => {
                rename(block.id, e.target.value.trim() || block.label);
                setRenaming(false);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setRenaming(false);
                }
              }}
              className="w-full rounded-md border border-[color:var(--color-text-strong)] bg-[color:var(--color-surface)] px-2 py-1 text-[13px] font-bold text-[color:var(--color-text-strong)] outline-none"
            />
          </div>
        ) : hasNodes && !block.expanded ? (
          <button
            type="button"
            onClick={() => toggleExpanded(block.id)}
            aria-controls={`block-body-${block.id}`}
            aria-label={`Ver el detalle del bloque: ${summaryText(summaryNodes)}`}
            // Sin `overflow-hidden`: lo que sobraba se recortaba sin dejar rastro. Ahora el
            // resumen ENVUELVE y la fila crece lo que haga falta, que es lo que hace la fila
            // cerrada de la Biblioteca.
            className="flex min-w-0 flex-1 items-center justify-between gap-3 px-2.5 py-2 text-left outline-none"
          >
            <StructureSummary nodes={summaryNodes} className="flex-1" />
            {totalBloque > 0 && !totalYaVisible && (
              <span className="shrink-0 text-xs font-black text-[color:var(--color-text-strong)]">
                {formatMeters(totalBloque)}
              </span>
            )}
          </button>
        ) : headerNode && !headerMudo ? (
          <div className="flex min-w-0 flex-1 items-center py-1.5 pl-2.5 pr-1">
            <BlockHeaderRow
              blockId={block.id}
              node={headerNode}
              sportId={sportId}
              hideRepeat={rail !== null && !hoisted}
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => toggleExpanded(block.id)}
            className="flex flex-1 items-center justify-between gap-2 truncate py-2 pl-2.5 pr-1 text-left text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)] outline-none focus-visible:text-[color:var(--color-text-strong)]"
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
        <span className="my-auto mr-1 flex shrink-0 items-center gap-1">
          <Popover.Root
            onOpenChange={(open) => {
              if (!open) setMenuView('acciones');
            }}
          >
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
                {menuView === 'acciones' ? (
                  <>
                    {headerNode && (
                      <button
                        type="button"
                        onClick={() => setEditandoCabecera(true)}
                        className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden />
                        Editar el paso
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setRenaming(true)}
                      className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden />
                      Renombrar
                    </button>
                    <button
                      type="button"
                      onClick={() => setMenuView('tipo')}
                      className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
                    >
                      <Repeat2 className="h-3.5 w-3.5" aria-hidden />
                      Cambiar tipo
                    </button>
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
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setMenuView('acciones')}
                      className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs font-bold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden />
                      Cambiar tipo
                    </button>
                    <div className="my-1 h-px bg-[color:var(--color-border)]" />
                    {KIND_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          changeKind(block.id, preset.id);
                          setMenuView('acciones');
                        }}
                        aria-current={preset.id === block.kind}
                        className={cn(
                          'flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs hover:bg-[color:var(--color-surface-muted)]',
                          preset.id === block.kind
                            ? 'font-bold text-[color:var(--color-text-strong)]'
                            : 'text-[color:var(--color-text)]',
                        )}
                      >
                        <span className="shrink-0 text-[color:var(--color-text-strong)]">
                          {preset.icon}
                        </span>
                        {preset.label}
                      </button>
                    ))}
                  </>
                )}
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
        </span>
      </div>

      {/* Reabrir el PRIMER paso entero. Va dentro de la tarjeta, encima de su cuerpo, en el
          sitio donde está el dato que se edita — no en un modal. */}
      {editandoCabecera && headerNode && (
        <div className="border-t border-[color:var(--color-border)] p-1.5">
          <SessionNodeCreateForm
            blockId={block.id}
            parentNodeId={null}
            sportId={sportId}
            nodeToEdit={headerNode}
            onDone={() => setEditandoCabecera(false)}
          />
        </div>
      )}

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
          {(railNodes.length > 0 || tieneVariaciones || puedeAnadirRango) && (
            <div className="flex items-stretch border-t border-[color:var(--color-border)]">
              <RepeatRail block={rail} sportColor={sportColor} depth={0} />
              <div className="min-w-0 flex-1 p-1.5">
                {/* Las variaciones del nodo raíz, en la MISMA caja hundida que usa el árbol:
                    la tarjeta es el bloque, su carril lleva el `12x` y su cabecera la línea
                    `100m`, así que aquí sólo falta lo que la serie hace por repetición.
                    `puedeAnadirRango` (sin esperar a `tieneVariaciones`) es lo que deja
                    crear el PRIMER rango de la cabecera: si solo se pintara con variantes
                    ya existentes, nunca se podría crear la primera — el control que la
                    crea es el mismo `NodeWorkSet` que las pinta. */}
                {(tieneVariaciones || puedeAnadirRango) && headerNode && (
                  <NodeWorkSet
                    blockId={block.id}
                    node={headerNode}
                    sportId={sportId}
                    withOwnLine={false}
                  />
                )}
                {railNodes.length > 0 ? (
                  <SessionBlockTree
                    blockId={block.id}
                    nodes={railNodes}
                    sportColor={sportColor}
                    sportId={sportId}
                    depthOffset={1}
                  />
                ) : (
                  // Solo variaciones, sin más estructura: `SessionBlockTree` no llega a
                  // pintarse (y con él, su "+ Añadir paso" de cierre), así que hace falta
                  // el mismo control aquí para poder seguir añadiendo pasos al bloque.
                  <AddStepControl blockId={block.id} parentNodeId={null} sportId={sportId} />
                )}
              </div>
            </div>
          )}

          {/*
            Bloque sin ninguna estructura todavía — el hueco real que arregla esta tanda.
            `addBlock` (composer "Añadir bloque") deja `nodes: []`, y hasta ahora no había
            ninguna forma humana de rellenarlo: solo el chat SIKU podía poblar `nodes`.
            `!puedeAnadirRango` evita pintar esto DOS veces: si el nodo cabecera repite, ya
            entra por la rama de arriba (con su "+ Añadir rango" encima).
          */}
          {railNodes.length === 0 && !tieneVariaciones && !puedeAnadirRango && (
            <div className="p-1.5">
              <AddStepControl
                blockId={block.id}
                parentNodeId={null}
                sportId={sportId}
                emptyBlock
                defaultOpen={autoStartStep}
              />
            </div>
          )}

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
                        <Icon
                          name="chevron-right"
                          size={12}
                          className="mt-0.5 shrink-0 text-[color:var(--color-text-faint)]"
                        />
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
