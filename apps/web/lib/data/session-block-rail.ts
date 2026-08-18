// DÓNDE ESTÁ LA REPETICIÓN DE UN BLOQUE — regla única.
//
// Un bloque puede traer su repetición escrita en dos sitios, y los dos son legítimos:
//
//   a) EN EL NODO RAÍZ — `12×100m`: el raíz repite y su volumen es la unidad.
//   b) EN UN HIJO ÚNICO — `800m` con un `2x (200 Crol / 100 Pies / 100 Pull)` dentro: el
//      raíz sólo declara el total y quien repite es el grupo que cuelga.
//
// La pantalla los pintaba distinto: (a) sacaba el carril a ras de tarjeta y (b) dibujaba
// una CAJA extra dentro con su propio carril, así que el mismo bloque con el dato colocado
// un nivel más abajo parecía otro componente. Y eso importa más de lo que parece: cuando
// esto venga del backend nadie va a controlar en qué nivel viene escrita la repetición.
//
// Aquí se resuelve UNA vez y en una función pura: la vista sólo pinta lo que le devuelve.

import type { V6ExerciseNode } from './session-editor-types';

export interface BlockRail {
  /** `2x`. */
  repeatLabel?: string;
  /** `d./1'`. */
  restLabel?: string;
}

export interface ResolvedBlockRail {
  /** Qué va en el carril del bloque, o `null` si el bloque no repite. */
  rail: BlockRail | null;
  /** Los nodos que van DENTRO del carril. */
  nodes: ReadonlyArray<V6ExerciseNode>;
  /**
   * `true` cuando la repetición se ha subido desde un hijo. La cabecera la necesita para
   * no repetirla en línea: dicha arriba y al lado sería el mismo dato dos veces.
   */
  hoisted: boolean;
}

/** Carril de un nodo suelto: su repetición y su descanso, o `null` si no repite. */
export function railOf(node: V6ExerciseNode | null | undefined): BlockRail | null {
  if (!node || (!node.multiplier && !node.rest)) return null;
  return {
    repeatLabel: node.multiplier?.toLowerCase(),
    restLabel: node.rest ? `${node.rest.mode}./${node.rest.value}` : undefined,
  };
}

/**
 * Resuelve el carril del bloque y qué cuelga de él.
 *
 * Prioridad: manda el nodo raíz. Sólo cuando el raíz NO repite y el cuerpo es exactamente
 * UN grupo que sí repite, ese grupo sube: se convierte en el carril y sus hijos pasan a ser
 * el cuerpo. Con dos o más nodos en el cuerpo no se sube nada, porque el carril del bloque
 * abrazaría también a los hermanos del que repite y estaría diciendo que se repiten todos.
 */
export function resolveBlockRail(
  headerNode: V6ExerciseNode | null | undefined,
  bodyNodes: ReadonlyArray<V6ExerciseNode>,
): ResolvedBlockRail {
  const propio = railOf(headerNode);
  if (propio) return { rail: propio, nodes: bodyNodes, hoisted: false };

  const unico = bodyNodes.length === 1 ? bodyNodes[0] : undefined;
  const tieneHijos = (unico?.children?.length ?? 0) > 0;
  const izado = tieneHijos ? railOf(unico) : null;

  if (izado && unico) return { rail: izado, nodes: unico.children ?? [], hoisted: true };

  return { rail: null, nodes: bodyNodes, hoisted: false };
}
