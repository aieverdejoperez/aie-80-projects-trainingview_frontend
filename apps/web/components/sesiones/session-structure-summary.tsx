'use client';

// Resumen de una estructura de sesión — FUENTE ÚNICA del estado MINIMIZADO del editor.
//
// Lo usan DOS sitios y por eso vive aquí y no dentro de uno de ellos:
//   · la tira de cabecera del panel (SessionZoneBar), y
//   · la cabecera de un bloque CONTRAÍDO, que si no no enseñaría nada.
// Cuando el bloque está expandido no se pinta: el cuerpo ya lo dice, y repetirlo
// arriba es ruido (regla de "cada dato en un único sitio").
//
// LO QUE SE ARREGLA AQUÍ (y por qué estaba mal desde la base)
// ----------------------------------------------------------
// 1. LA ESTRUCTURA SE PERDÍA EN EL DATO, NO EN LA VISTA. `toSegments` APLANABA el árbol a
//    una lista de tramos y sólo emitía los nodos con volumen propio: un grupo que repite
//    pero no tiene volumen —el `2x (200 Crol / 100 Pies / 100 Pull)` de dentro de un bloque
//    de 800 m— desaparecía entero, y sus hijos salían como hermanos sueltos. El resumen
//    decía 400 m donde había 800, y no había forma de saber qué colgaba de qué. La vista no
//    podía agrupar porque el dato ya llegaba desestructurado, así que ahora se emite un
//    ÁRBOL (`toStructure`) y la vista pinta cada grupo como una caja con su carril.
//
//    Alternativa descartada: lista plana con marcas de apertura/cierre. Rinde lo mismo pero
//    obliga a la vista a reconstruir la pila dentro de un `map()`, y una marca que falte da
//    una anidación incorrecta que ningún tipo detecta. Con un árbol lo garantiza el compilador.
//
// 2. LAS VARIACIONES NO SE VEÍAN. `1º-4º | Z1 | d./10"` cuelga de la serie y no tiene
//    volumen, así que el aplanado la tiraba — y con ella TODA la intensidad del bloque: un
//    `12×100m` minimizado no decía ni una zona. Ahora viajan colgadas de su serie, en la
//    misma caja hundida que usa el árbol desplegado.
//
// 3. EL CONTENIDO SE CORTABA EN SILENCIO. Los dos consumidores envolvían esto en
//    `overflow-x-auto` con la barra de scroll oculta: lo que no cabía se salía y no quedaba
//    ni rastro (la tira de la sesión terminaba a media palabra, en "Su"), y encima ese
//    scroll escondido es inalcanzable con teclado. Ahora ENVUELVE: todo el texto visible,
//    en miniatura, que es como se comporta la fila cerrada de la Biblioteca.
//
// Y se pinta con los MISMOS componentes que la Biblioteca y que el árbol desplegado
// (`shared/session-format`): carril, línea densa y caja hundida. Aquí había una copia a
// mano de la línea —volumen, chip de zona, separador y descanso— que ya se había ido
// separando del original (el descanso a 13 px donde el compartido lo pinta a 12).

import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import { RepeatRail, WorkLine, type WorkLineVM, WorkSet } from '@/shared/session-format';
import { getZoneColorInfo } from '@/shared/ui';
import type { ReactNode } from 'react';

/** "Z3", "z3b", "Z2-Z4" → 3 / 2. Cualquier otra cosa → null. */
export function zoneNumber(zone: string | undefined): number | null {
  const digits = String(zone ?? '').replace(/\D/g, '');
  if (!digits) return null;
  const value = Number(digits[0]);
  return value >= 1 && value <= 5 ? value : null;
}

/**
 * Un nodo del resumen. Conserva la jerarquía del árbol:
 *  · `group` = un nodo que REPITE (o descansa entre vueltas) sin volumen propio. Su `2x`
 *    manda sobre todo lo que lleva en `children`, a la profundidad que sea.
 *  · `line`  = una serie, con sus variaciones por repetición colgando de ella.
 */
export type StructureNode =
  | { kind: 'line'; key: string; line: WorkLineVM; variants: WorkLineVM[] }
  | {
      kind: 'group';
      key: string;
      repeatLabel?: string;
      restLabel?: string;
      children: StructureNode[];
    };

/**
 * ¿Este hijo es una VARIACIÓN por repetición y no estructura?
 *
 * Misma regla que el árbol desplegado (`session-block-tree`): si las dos vistas clasifican
 * distinto, el mismo nodo sale como fila propia en una y como variante en la otra.
 */
export function isVariantNode(node: V6ExerciseNode): boolean {
  return node.kind === 'info' || Boolean(node.text?.startsWith('['));
}

/** Un nodo traducido a la línea compartida. */
function lineOf(node: V6ExerciseNode, key: string): WorkLineVM {
  // Repeticiones y volumen van JUNTOS y sin separador: son una sola cifra (`12×100m`).
  // Un nodo de info no tiene volumen y su texto ES la cantidad (`1º-4º`).
  const amount = node.multiplier
    ? `${node.multiplier.replace(/x$/i, '×')}${node.volume ?? ''}`
    : (node.volume ?? node.text ?? '');
  const note = [node.style, node.exerciseType, ...(node.material ?? [])]
    .filter(Boolean)
    .join(' · ');
  return {
    id: key,
    amount,
    note: note || undefined,
    zone: node.zone,
    zoneColor: node.zone ? getZoneColorInfo(node.zone).token : undefined,
    rest: node.rest ? `${node.rest.mode}./${node.rest.value}` : undefined,
    pace: node.pace,
  };
}

function tieneAlgoQueDecir(line: WorkLineVM): boolean {
  return Boolean(line.amount || line.note || line.zone || line.rest || line.pace);
}

/** Una variación, con la clave estable de su ruta en el árbol. */
export interface VariantEntry {
  node: V6ExerciseNode;
  key: string;
}

/**
 * ¿El nodo tiene LÍNEA PROPIA? Es la condición para que pueda tener variaciones: una
 * variación es "esta serie según la repetición", así que hace falta una serie de la que
 * colgar. Un nodo que sólo repite —el `3x` que envuelve tres rondas— cuelga RONDAS, no
 * variaciones, aunque el modelo las envuelva en el mismo `info Variación`.
 */
function tieneLineaPropia(node: V6ExerciseNode): boolean {
  return Boolean(node.volume || node.text);
}

/** ¿Este nodo aporta algo a una línea? Mismo criterio que `tieneAlgoQueDecir`, sobre el nodo. */
function nodoDiceAlgo(node: V6ExerciseNode): boolean {
  return Boolean(
    node.multiplier ||
      node.volume ||
      node.text ||
      node.style ||
      node.exerciseType ||
      node.material?.length ||
      node.zone ||
      node.rest ||
      node.pace,
  );
}

/**
 * Las variaciones de una serie, APLANADAS.
 *
 * Se BAJA por los hijos porque el modelo mete un envoltorio: `12×100m` no cuelga sus cuatro
 * variaciones directamente, sino de un nodo `info Variación` sin texto propio —que existe para
 * que `computeTotalMeters` sepa que enumeran repeticiones y no las multiplique otra vez—.
 * Quedándose en el primer nivel, ese envoltorio no dice nada, se descarta por vacío y con él
 * se van las cuatro zonas del bloque.
 */
function flattenVariants(nodes: ReadonlyArray<V6ExerciseNode>, prefix: string): VariantEntry[] {
  const out: VariantEntry[] = [];
  for (const node of nodes) {
    const key = `${prefix}${node.id}`;
    if (nodoDiceAlgo(node)) out.push({ node, key });
    if (node.children?.length) out.push(...flattenVariants(node.children, `${key}-`));
  }
  return out;
}

/**
 * Reparte los hijos de un nodo entre VARIACIONES y ESTRUCTURA — regla ÚNICA, la misma para
 * el resumen minimizado, para el árbol desplegado y para la tarjeta del bloque.
 *
 * Existe porque la relación variación↔serie se estaba perdiendo por el camino: la tarjeta
 * bajaba al cuerpo los hijos del nodo raíz como nodos de primer nivel, y ahí las cuatro
 * variaciones de un `12×100m` ya no eran variaciones de nada — cada una abría su propia
 * tarjeta con su marco y su carril vacío. Con el reparto en una función pura, quien pinta
 * recibe las dos listas ya separadas y no puede confundirlas.
 */
export function splitVariantChildren(
  node: V6ExerciseNode,
  prefix = '',
): { variants: VariantEntry[]; blocks: V6ExerciseNode[] } {
  const hijos = node.children ?? [];
  if (!tieneLineaPropia(node)) return { variants: [], blocks: [...hijos] };
  return {
    variants: flattenVariants(hijos.filter(isVariantNode), prefix),
    blocks: hijos.filter((hijo) => !isVariantNode(hijo)),
  };
}

/**
 * Traduce el árbol de nodos al árbol del resumen, en orden de lectura.
 *
 * Un nodo SIN volumen que sólo agrupa —ni repite ni descansa: andamiaje del modelo, no algo
 * que el entrenador haya escrito— no abre caja y sus hijos suben al nivel del padre. Es lo
 * mismo que hace el árbol desplegado (`soloAgrupa`), así que las dos vistas anidan igual.
 */
export function toStructure(nodes: ReadonlyArray<V6ExerciseNode>, prefix = ''): StructureNode[] {
  const out: StructureNode[] = [];

  for (const node of nodes) {
    const key = `${prefix}${node.id}`;
    const hijos = node.children ?? [];

    if (node.volume) {
      // Serie con volumen propio: sus variaciones cuelgan de ella y lo que NO sea variación
      // es estructura de verdad y sigue detrás, al mismo nivel.
      const { variants, blocks } = splitVariantChildren(node, `${key}-`);
      out.push({
        kind: 'line',
        key,
        line: lineOf(node, key),
        variants: variants.map((v) => lineOf(v.node, v.key)),
      });
      out.push(...toStructure(blocks, `${key}-`));
      continue;
    }

    if (hijos.length === 0) {
      const line = lineOf(node, key);
      if (tieneAlgoQueDecir(line)) out.push({ kind: 'line', key, line, variants: [] });
      continue;
    }

    const children = toStructure(hijos, `${key}-`);
    if (node.multiplier || node.rest) {
      out.push({
        kind: 'group',
        key,
        repeatLabel: node.multiplier?.toLowerCase(),
        restLabel: node.rest ? `${node.rest.mode}./${node.rest.value}` : undefined,
        children,
      });
    } else {
      out.push(...children);
    }
  }

  return out;
}

/** Los datos de una línea, en el mismo orden en que se pintan. */
function lineText(line: WorkLineVM): string {
  return [line.amount, line.note, line.zone, line.rest, line.pace].filter(Boolean).join(' ');
}

/**
 * Texto plano del resumen, para `aria-label` y tooltips.
 *
 * Los paréntesis no son adorno: son la única forma de que un lector de pantalla oiga la
 * misma agrupación que se ve. "2x d./1' (200m + 100m)" dice qué multiplica el `2x`; sin
 * ellos se leía una ristra donde el `2x` parecía un tramo más — cuando no desaparecía.
 */
export function summaryText(nodes: ReadonlyArray<V6ExerciseNode>): string {
  return structureText(toStructure(nodes));
}

function structureText(nodes: ReadonlyArray<StructureNode>): string {
  return nodes
    .map((node) => {
      if (node.kind === 'group') {
        const marca = [node.repeatLabel, node.restLabel].filter(Boolean).join(' ');
        const dentro = structureText(node.children);
        return [marca, dentro && `(${dentro})`].filter(Boolean).join(' ');
      }
      return [lineText(node.line), ...node.variants.map(lineText)].filter(Boolean).join(' + ');
    })
    .filter(Boolean)
    .join(' + ');
}

/** El `+` que separa dos tramos consecutivos. */
function Plus() {
  return (
    <span aria-hidden className="shrink-0 text-xs text-[color:var(--color-label)]">
      +
    </span>
  );
}

/**
 * Un grupo: su carril con el `2x` y, PEGADO a él, todo lo que multiplica.
 *
 * Es la misma caja que la fila cerrada de un bloque en la Biblioteca —carril teñido con el
 * color del deporte + contenido sobre la superficie de la tarjeta— porque es el mismo dato.
 * El tinte se aclara al anidar (`RepeatRail` lo hace por profundidad), así que el `2x` de
 * fuera se distingue del de dentro sin necesidad de más marcas.
 *
 * `max-w-full` + `flex-wrap` es lo que impide que la caja se salga: cuando no cabe, salta de
 * línea DENTRO de la caja y la unidad visual se conserva aunque ocupe dos filas.
 */
function GroupBox({
  node,
  sportColor,
  depth,
}: {
  node: Extract<StructureNode, { kind: 'group' }>;
  sportColor: string;
  depth: number;
}) {
  return (
    <span className="flex min-w-0 max-w-full items-stretch overflow-hidden rounded-[8px] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]">
      <RepeatRail
        block={{ repeatLabel: node.repeatLabel, restLabel: node.restLabel }}
        sportColor={sportColor}
        depth={depth}
        dense
      />
      <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 px-2 py-1">
        {renderNodes(node.children, sportColor, depth + 1)}
      </span>
    </span>
  );
}

/**
 * Pinta una lista de nodos como HERMANOS del flujo que los envuelve (devuelve un array, no
 * un contenedor propio): si cada lista abriera su propio `flex`, sus tramos no podrían
 * repartirse entre las líneas del `wrap` de fuera y volveríamos a desbordar.
 */
function renderNodes(
  nodes: ReadonlyArray<StructureNode>,
  sportColor: string,
  depth: number,
): ReactNode[] {
  const out: ReactNode[] = [];
  nodes.forEach((node, index) => {
    if (index > 0) out.push(<Plus key={`${node.key}-mas`} />);
    out.push(
      node.kind === 'group' ? (
        <GroupBox key={node.key} node={node} sportColor={sportColor} depth={depth} />
      ) : node.variants.length > 0 ? (
        // Serie con variaciones: la caja hundida es la MISMA del árbol desplegado, así que
        // "estas variaciones son de esta serie" se lee igual esté el bloque abierto o no.
        <WorkSet key={node.key} set={node.line} variants={node.variants} dense />
      ) : (
        <WorkLine key={node.key} line={node.line} dense />
      ),
    );
  });
  return out;
}

export function StructureSummary({
  nodes,
  rail,
  sportColor = 'var(--color-primary)',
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
  const items = toStructure(nodes);
  if (items.length === 0) return null;

  const conCarril = Boolean(rail?.repeatLabel || rail?.restLabel);

  return (
    // `items-stretch` para que el carril del bloque llegue de arriba abajo aunque el
    // contenido ocupe varias líneas, igual que en la Biblioteca.
    <span className={cn('flex min-w-0 items-stretch gap-1.5', className)}>
      {conCarril && rail && <RepeatRail block={rail} sportColor={sportColor} depth={0} dense />}
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 gap-y-1">
        {renderNodes(items, sportColor, conCarril ? 1 : 0)}
      </span>
    </span>
  );
}
