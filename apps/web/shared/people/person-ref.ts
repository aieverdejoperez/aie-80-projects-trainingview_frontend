// LA MISMA PERSONA, EL MISMO ID. Un único namespace de persona para todo el producto.
//
// EL PROBLEMA RAÍZ QUE ESTO CIERRA (PERSONAL_Y_TEAMS_ANALISIS §6.A)
//
// Hoy hay CUATRO ids distintos para el mismo señor y ninguno se puede cruzar con otro:
// `Coach.id` (`coach-*`), `TeamMember.id` (`tm-athlete-*`, `tm-staff-*`), `Athlete.id`
// (`ath-*`) y `AccessGrant.granteeId`. Ni una persona aparece dos veces con el mismo id:
// «Núria» existe como `usr-nuria-vidal` en el directorio y como `tm-athlete-nuria` en el
// roster, sin relación entre las dos. El único fixture que intentó cruzar
// (`access-grants.json`) acierta con los `ath-*` y falla con los `coach-*`.
//
// Sin un id de persona compartido NO ES CONSTRUIBLE ninguna de las tres cosas que el
// producto necesita: el circuito de la invitación (¿quién invita? ¿a quién entra?), la
// agrupación de Personal, y la autoría («¿quién programó esta sesión?»).
//
// LA DISTINCIÓN QUE INTRODUCE, Y QUE HOY NO EXISTE
//
// `Coach.id` y `TeamMember.id` dejan de ser «la persona» y pasan a ser «la relación».
// `personId` es la persona. Son dos cosas distintas: la misma persona puede ser a la vez
// tu fisio en Teams y tu fisio en Personal, y hasta ahora no había forma de saber que
// eran el mismo.
//
// Vive en `shared/` por el mismo motivo que `access-scopes.ts` y `professional-kind.ts`:
// lo necesitan varias features a la vez y una feature no puede importar de otra (B1).

import { z } from 'zod';

/**
 * Referencia MÍNIMA a una persona: lo justo para pintar una fila y poder enlazarla.
 *
 * No lleva correo, ni rol, ni deportes a propósito. Un `PersonRef` viaja dentro de otros
 * objetos (una invitación, una concesión, la autoría de una sesión) y engordarlo obligaría
 * a cada productor a rellenar campos que no tiene a mano — que es exactamente por lo que
 * hoy viajan nombres sueltos sin id (`assignedBy` en el widget de Inicio, `authorName` en
 * los comentarios de sesión: texto que no es atribuible ni enlazable).
 */
export const PersonRefSchema = z
  .object({
    /** ÚNICO namespace de persona en todo el producto. */
    personId: z.string().min(1),
    name: z.string().min(1),
    /**
     * `null` es una foto que no existe, y se dice con `null` y no con `undefined`: la
     * ausencia tiene que ser un valor para que la interfaz pueda decidir (iniciales) en vez
     * de tropezarse.
     */
    avatarUrl: z.string().url().nullable().default(null),
  })
  .strict();
export type PersonRef = z.infer<typeof PersonRefSchema>;
