// QUÉ ES CADA PERSONA DE TU EQUIPO. Un vocabulario cerrado, para toda la aplicación.
//
// POR QUÉ HACE FALTA, Y POR QUÉ EN `shared/`
//
// Hasta ahora el papel de una persona se escribía de dos formas incompatibles y ninguna
// servía para trabajar:
//
//  · `Coach.role` en Personal es un `string` LIBRE — «Coach principal», «Fuerza»,
//    «Técnica de nado». No se puede agrupar por él, ni filtrar, ni contar; y el modal de
//    invitar ni siquiera lo pide, así que todo el que entra por ahí llega sin papel.
//  · `TeamStaff.specialty` en Teams es otro `string` libre, y encima está en el lado
//    equivocado: el fisio y el nutricionista trabajan SOBRE TI, no en tu roster.
//
// El resultado es que la pregunta que la gente viene a hacerse aquí —«¿a quién llamo
// para esto?»— no tiene respuesta. Con siete personas en la lista, el tipo es la única
// forma de encontrar a alguien de un vistazo.
//
// Vive en `shared/` por la misma razón que `access-scopes.ts`: lo necesitan Personal y
// Teams a la vez, y una feature no puede importar de otra (guard B1). `shared/` no
// depende de nadie, así que es el sitio de lo que todos usan y nadie posee.

import { z } from 'zod';

/**
 * Los ocho papeles. Cerrado a propósito: una lista abierta vuelve a ser texto libre con
 * otro nombre. `other` existe para no obligar a mentir, y `roleLabel` sigue estando para
 * el matiz que ningún enum captura («Técnica de nado»).
 */
export const ProfessionalKindSchema = z.enum([
  'head_coach',
  'assistant_coach',
  'strength_coach',
  'physio',
  'nutritionist',
  'psychologist',
  'physician',
  'other',
]);
export type ProfessionalKind = z.infer<typeof ProfessionalKindSchema>;

/** Los ocho, en el orden en que se ofrecen: primero quien entrena, luego quien cuida. */
export const PROFESSIONAL_KINDS = [
  'head_coach',
  'assistant_coach',
  'strength_coach',
  'physio',
  'nutritionist',
  'psychologist',
  'physician',
  'other',
] as const;

/**
 * Quién ENTRENA y quién no. No es una etiqueta: decide si tiene sentido preguntar «¿qué
 * deportes?».
 *
 * El caso que lo obliga: el modal de invitar de Personal exige al menos una disciplina
 * (`invite-coach-modal.tsx`), y **un nutricionista no entrena ningún deporte**. Para
 * darlo de alta había que mentirle al formulario eligiendo un deporte cualquiera, y esa
 * mentira quedaba guardada. Con esto, a quien no entrena no se le pregunta.
 */
const TRAINING_KINDS: readonly ProfessionalKind[] = [
  'head_coach',
  'assistant_coach',
  'strength_coach',
];

export function trainsSports(kind: ProfessionalKind): boolean {
  return TRAINING_KINDS.includes(kind);
}
