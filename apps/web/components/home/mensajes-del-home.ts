// De un hilo de mensajería a una fila de la tarjeta «Mensajes» del inicio.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTA PIEZA EXISTE, Y POR QUÉ VIVE EN `components/`
//
// La tarjeta «Mensajes» del inicio está construida —`MessagesCard`, con sus filtros, su
// contador de sin leer y su composer— y NUNCA enseñaba nada: `dashboard.messages` viene
// del DTO del home, y el backend lo documenta así, con estas palabras:
//
//     // Sin módulo de mensajería: siempre vacío.
//     [property: JsonPropertyName("messages")] IReadOnlyList<object> Messages,
//
// Pero mensajería SÍ existe como módulo propio, con endpoints reales —`messaging` está
// además en `real-app-modules.ts`— y su `Thread` trae exactamente lo que la tarjeta pide.
// O sea: el dato existe, sólo que no viaja por donde la tarjeta lo esperaba.
//
// Vive en `components/` y no en `features/home/` porque el guard B1 prohíbe que una
// feature importe de otra, con razón: son dos dominios. El sitio donde dos features se
// juntan es la capa de composición, igual que `components/social/columna-del-muro.tsx`.

import type { HomeMessage } from '@/features/home';
import type { Thread } from '@/features/messaging';
import { hace } from '@/shared/utils/hace';

/**
 * Cuántas caben en la tarjeta. El Figma (`19681:28680`) dibuja tres hilos y el composer;
 * con más, la tarjeta crece por debajo del resto de la columna y descuadra la rejilla.
 */
export const MENSAJES_EN_EL_INICIO = 3;

/** Qué se enseña como adjunto según lo último que se mandó en el hilo. */
const ADJUNTO_POR_TIPO: Record<string, string> = {
  image: 'Imagen',
  voice: 'Nota de voz',
  file: 'Archivo',
};

/**
 * Los hilos más recientes, en la forma que pinta la tarjeta.
 *
 * Se ORDENA aquí y no se confía en el orden de llegada: el contrato no promete ninguno, y
 * una tarjeta que dice «lo último» enseñando lo tercero más reciente es peor que no
 * decirlo. Y se cortan a `MENSAJES_EN_EL_INICIO` DESPUÉS de ordenar — cortando antes se
 * quedarían tres cualesquiera.
 */
export function mensajesDelInicio(
  hilos: readonly Thread[],
  limite: number = MENSAJES_EN_EL_INICIO,
): HomeMessage[] {
  return [...hilos]
    .sort((a, b) => b.updatedAtUtc.localeCompare(a.updatedAtUtc))
    .slice(0, limite)
    .map((hilo) => ({
      id: hilo.id,
      from: hilo.participant.name,
      initials: hilo.participant.initials,
      // `roleLabel` es nullable: un hilo sin rol no lleva etiqueta, no lleva «null».
      tag: hilo.participant.roleLabel ?? '',
      // Un hilo recién abierto no tiene último mensaje. Se dice, en vez de dejar la
      // fila con un hueco donde debería ir el texto.
      preview: hilo.lastMessage?.text ?? 'Todavía no habéis escrito nada',
      // La hora, legible. El contrato manda un ISO.
      time: hilo.lastMessage ? hace(hilo.lastMessage.sentAtUtc) : hace(hilo.updatedAtUtc),
      unread: hilo.unreadCount > 0,
      // El adjunto sale del TIPO de lo último enviado. Si fue texto no hay adjunto:
      // pintar «Archivo» en un hilo de solo texto es inventarse un adjunto.
      attachment: hilo.lastMessage ? (ADJUNTO_POR_TIPO[hilo.lastMessage.kind] ?? null) : null,
    }));
}
