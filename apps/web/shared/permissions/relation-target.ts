// A QUÉ te da acceso una relación. UN SOLO vocabulario de destino para todo el producto.
//
// POR QUÉ HACE FALTA (PERSONAL_Y_TEAMS_ANALISIS §6.C)
//
// Hoy el mismo hecho —«¿sobre qué alcanza esta relación?»— está escrito TRES veces y de
// tres formas incompatibles:
//
//   · `CoachInvitationTarget.kind: 'coaching' | 'season'`  (planning/my-coaches)
//   · `InvitationTarget.kind: 'coaching' | 'group'`        (athletes)
//   · `Subject.kind: 'self' | 'athlete' | 'group'`         (lib/coaching/subject.ts)
//
// Tres vocabularios significa que traducir de uno a otro es obligatorio, y traducir es
// donde se pierden los permisos: una invitación creada «a una temporada» que llega al otro
// lado como «a todo mi entrenamiento» concede de más y nadie se entera.
//
// LA DECISIÓN QUE CAMBIA: `kind: 'all'` ES EXPLÍCITO
//
// «Todo» deja de decirse omitiendo el campo. Hoy `Coach.target` es `.optional()` y quien
// no lo manda acaba en la sección «sin ámbito declarado» de Personal —una deuda invisible
// que se hereda—. Con `'all'` hay una forma, y sólo una, de decir «me ve entero», y se
// puede distinguir de «nadie declaró nada».
//
// El NOMBRE viaja junto al id (`seasonName`, `groupName`) para que la fila pueda decir a
// qué te invitaron sin volver a pedir la lista de temporadas. Sin eso, una bandeja de
// invitaciones tendría que hacer N peticiones para poder pintarse.

import { z } from 'zod';

export const RelationTargetKindSchema = z.enum(['all', 'season', 'group']);
export type RelationTargetKind = z.infer<typeof RelationTargetKindSchema>;

export const RelationTargetSchema = z
  .object({
    kind: RelationTargetKindSchema,
    /** Obligatorio con `kind: 'season'`; `null` en los demás casos. */
    seasonId: z.string().min(1).nullable().default(null),
    seasonName: z.string().min(1).nullable().default(null),
    /** Obligatorio con `kind: 'group'`; `null` en los demás casos. */
    groupId: z.string().min(1).nullable().default(null),
    groupName: z.string().min(1).nullable().default(null),
  })
  .strict()
  .refine((target) => target.kind !== 'season' || Boolean(target.seasonId), {
    message: 'Un destino de temporada tiene que decir a qué temporada',
    path: ['seasonId'],
  })
  .refine((target) => target.kind !== 'group' || Boolean(target.groupId), {
    message: 'Un destino de grupo tiene que decir a qué grupo',
    path: ['groupId'],
  });
export type RelationTarget = z.infer<typeof RelationTargetSchema>;

/**
 * El nombre legible del destino, o `null` cuando es «todo» (que no tiene nombre propio y
 * lo pone el diccionario de la pantalla, no el dato).
 *
 * Existe para que ninguna vista tenga que volver a escribir el `switch` sobre `kind`: en
 * cuanto ese switch se escribe dos veces, una de las dos se queda atrás.
 */
export function relationTargetName(target: RelationTarget): string | null {
  if (target.kind === 'season') return target.seasonName ?? target.seasonId;
  if (target.kind === 'group') return target.groupName ?? target.groupId;
  return null;
}
