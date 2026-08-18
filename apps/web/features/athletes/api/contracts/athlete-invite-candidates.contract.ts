// API contract — BUSCAR A QUIÉN INVITAR (sugerencias del campo "Correo o usuario").
//
// ⚠️ FRONTEND-FIRST · GAP BACKEND ⚠️
// El AppApi no expone hoy NINGÚN buscador de personas: no hay `athletes/search`, ni
// `users/search`, ni directorio. Este contrato `.strict()` + su mock MSW SON la SPEC
// EJECUTABLE que el backend tendrá que cumplir. Ruta prevista (el prefijo `/api/v1` lo
// pone `apiClient`):
//
//   GET athletes/invitations/candidates?q=…&limit=…  → { items, hasMore }
//
// POR QUÉ COLGADO DE `athletes/invitations` Y NO UN `users/search` GENÉRICO
// Lo que se busca aquí no es "un usuario cualquiera": es *alguien a quien PUEDO invitar
// desde este roster*. La respuesta lleva la relación que ya tengo con esa persona
// (`relation`), que sólo existe respecto al entrenador autenticado. Un `users/search`
// global tendría que devolver lo mismo para todo el mundo y, además, sería el endpoint
// que cualquier otra parte del producto reutilizaría para enumerar la base de usuarios.
// Colgarlo del recurso que lo justifica mantiene el alcance —y el permiso— acotado:
// quien no puede invitar, no puede buscar.
//
// QUÉ SE BUSCA (los tres campos, porque el entrenador no sabe cuál recuerda)
//   · NOMBRE  — "por si los buscamos por nombre" (Laurent). Es el caso principal: se
//     escribe "lucia" y salen las Lucías.
//   · HANDLE  — `@usuario`, con o sin arroba.
//   · CORREO  — pero SÓLO coincidencia exacta y completa. Ver la nota de privacidad.
//
// QUÉ DEVUELVE CADA RESULTADO
// Lo justo para pintar la fila del desplegable —foto circular, nombre, y debajo el handle
// o el correo— más lo que evita dos errores caros:
//   · `initials` YA CALCULADAS POR EL SERVIDOR, igual que `ThreadParticipant.initials` y
//     `MutualContact.initials`. No se derivan en el cliente porque cada pantalla las
//     derivaría distinto (una toma dos palabras, otra tres) y la misma persona saldría
//     con iniciales diferentes en el buscador y en la lista de solicitudes.
//   · `contextLabel` para DESAMBIGUAR. Dos "Lucía Gómez" son indistinguibles por nombre y
//     avatar; la etiqueta dice por qué esa persona te aparece a ti ("Tus atletas",
//     "Club Running Madrid", "3 conocidos en común"). Es texto ya compuesto por el
//     servidor —como `MutualContact.contextLabel`— porque depende de datos de relación
//     que el cliente no tiene.
//   · `relation`, la pieza que impide el error más visible: invitar dos veces a la misma
//     persona. Ver abajo.
//
// ─────────────────────────────────────────────────────────────────────────────────────
// PRIVACIDAD — ESTA ES LA DECISIÓN IMPORTANTE, Y ES VINCULANTE PARA EL BACKEND
// ─────────────────────────────────────────────────────────────────────────────────────
// Un buscador de personas por correo es, si se hace mal, un ENUMERADOR DE USUARIOS:
// pruebas prefijos ("a", "ab", "abc"…) y te llevas el padrón. Reglas:
//
// 1. CORREO: coincidencia EXACTA Y COMPLETA, nunca por prefijo ni por subcadena.
//    `q = "lucia@club.es"` puede encontrar a Lucía; `q = "lucia@"` o `q = "@club.es"`
//    NO devuelven a nadie por correo. Escribir el correo entero significa que ya lo
//    conocías: no se te revela nada que no supieras.
// 2. Un acierto por correo EXACTO de alguien FUERA de tu círculo devuelve la ficha
//    MÍNIMA: nombre, iniciales, avatar. Sin handle y sin `contextLabel` —no se te
//    regala su identidad pública ni con quién comparte grupo—. Esto no filtra nada
//    nuevo: `POST athletes/invitations` ya distingue hoy `not_found` de un envío
//    correcto, así que la existencia de esa cuenta era deducible igualmente. Lo que
//    se evita es que el buscador amplíe esa filtración con datos de perfil.
// 3. NOMBRE y HANDLE: sólo dentro de tu CÍRCULO VISIBLE —tus atletas, los miembros de
//    tus grupos, quien te ha mandado una solicitud o a quien has invitado— MÁS los
//    usuarios que se han marcado como localizables (`discoverable` en su perfil). Un
//    usuario que no es tuyo y no quiere ser encontrado, no sale. El backend NO debe
//    ampliar esto "para que salgan más resultados": la lista corta es la correcta.
// 4. Coincidencia por PREFIJO DE PALABRA, no por subcadena. "gom" encuentra a "Lucía
//    Gómez"; "ome" no encuentra a nadie. Sin esto, dos letras barren el directorio.
// 5. MÍNIMO 2 CARACTERES (`MIN_QUERY_LENGTH`). Con uno, cualquier consulta devuelve
//    medio padrón y deja de ser una búsqueda.
// 6. LÍMITE DE FRECUENCIA — obligatorio en backend. Sugerido: 20 peticiones/minuto por
//    usuario autenticado, y un tope diario de aciertos por correo exacto (p. ej. 50/día)
//    porque ése es el vector real de enumeración: un script que prueba una lista de
//    correos robada para saber cuáles están dados de alta. Al pasarse: **429** con
//    `Retry-After`. El cliente lo trata como error genérico, no reintenta solo.
// 7. NUNCA salen: cuentas desactivadas, ni quien te haya bloqueado.
//
// ─────────────────────────────────────────────────────────────────────────────────────
// PAGINACIÓN: NO HAY, Y ES A PROPÓSITO
// Esto es un type-ahead, no un directorio navegable. `limit` va de 1 a 10 (por defecto 8)
// y la respuesta trae `hasMore` para poder decir "afina la búsqueda". Un cursor con
// scroll infinito convertiría el desplegable en una superficie de enumeración paginada
// —justo lo que la regla 4 evita— y además nadie recorre 200 sugerencias: se escriben
// dos letras más. Si `hasMore` es true la interfaz pide precisión, no más páginas.
//
// Casing camelCase, objetos `.strict()`, fechas ISO con offset (aquí no hay ninguna).

import { apiClient } from '@/lib/api/client';
import { z } from 'zod';

/**
 * Longitud mínima de la consulta. Vive en el contrato —y no suelta en la vista— porque
 * es la MISMA regla en los dos lados: el cliente no pregunta por debajo de este umbral y
 * el servidor responde 400 si alguien lo hace igualmente. Dos constantes distintas se
 * desincronizan y aparece el 400 que nadie esperaba.
 */
export const MIN_QUERY_LENGTH = 2;

/** Tope de sugerencias. Ver "PAGINACIÓN" en la cabecera. */
export const MAX_CANDIDATE_RESULTS = 10;
export const DEFAULT_CANDIDATE_RESULTS = 8;

/**
 * Qué relación tengo YA con esa persona. Sin esto la lista miente: el entrenador ve a
 * quien ya entrena con él, le invita otra vez y se come un 409 que podría haberse
 * evitado antes de pulsar. Cada valor tiene consecuencia distinta en la interfaz:
 *
 *   · `invitable`       → se puede elegir y enviar.
 *   · `already_athlete` → se MUESTRA (para que no lo busques otra vez pensando que no
 *                          está) pero no se puede seleccionar. Es un dato, no un error.
 *   · `already_invited` → igual, con "invitación pendiente": la salida es esperar.
 *   · `self`            → eres tú. Sale para no dejarte pensando que tu cuenta no existe.
 *
 * Es el mismo vocabulario que `InvitationErrorCode` menos `not_found` (aquí no aplica:
 * si sale en la lista, existe), y a propósito: son el mismo hecho antes y después de
 * pulsar. Divergir el vocabulario obligaría a mantener dos tablas de traducción.
 */
export const InviteCandidateRelationSchema = z.enum([
  'invitable',
  'already_athlete',
  'already_invited',
  'self',
]);
export type InviteCandidateRelation = z.infer<typeof InviteCandidateRelationSchema>;

/**
 * Por qué campo ha entrado este resultado. No es decoración: decide qué se pinta en la
 * segunda línea de la fila. Si acertaste por correo, enseñar el handle sería contestar a
 * otra pregunta; y si acertaste por nombre, el correo NO debe salir (regla 2 de
 * privacidad). El servidor lo sabe con certeza, el cliente sólo lo adivinaría.
 */
export const InviteCandidateMatchFieldSchema = z.enum(['name', 'handle', 'email']);
export type InviteCandidateMatchField = z.infer<typeof InviteCandidateMatchFieldSchema>;

/** Una persona sugerida en el desplegable. */
export const InviteCandidateSchema = z
  .object({
    /**
     * Id de usuario. NO se manda en `POST athletes/invitations`: ese endpoint invita por
     * `identifier` (correo o handle) y así sigue. Aquí sirve de `key` de React y de
     * `aria-activedescendant`, y deja la puerta abierta a que el POST acepte un id el
     * día que el backend lo prefiera.
     */
    id: z.string().min(1),
    name: z.string().min(1),
    /**
     * Handle SIN arroba (`lucia_runs`). La arroba la pone la interfaz: guardarla en el
     * dato obliga a quitarla en cada comparación, que es de donde salen los "@@usuario".
     * `null` cuando no procede enseñarlo (acierto por correo exacto fuera del círculo).
     */
    handle: z.string().min(1).nullable(),
    /**
     * Correo. `null` SALVO que la consulta fuera ese correo exacto — regla 1 de
     * privacidad. Que sea nullable no es opcionalidad de implementación: es la regla.
     */
    email: z.string().email().nullable(),
    /** Iniciales ya calculadas por el servidor (máx. 3). */
    initials: z.string().min(1).max(3),
    avatarUrl: z.string().url().nullable(),
    /**
     * Por qué te sale a TI. Desambigua dos personas del mismo nombre. `null` cuando no
     * hay contexto que enseñar sin filtrar de más (regla 2).
     */
    contextLabel: z.string().min(1).nullable(),
    relation: InviteCandidateRelationSchema,
    matchedOn: InviteCandidateMatchFieldSchema,
  })
  .strict();
export type InviteCandidate = z.infer<typeof InviteCandidateSchema>;

/**
 * Respuesta del buscador.
 *
 * Es un objeto y no un array pelado —a diferencia de `ThreadsResponse`— porque `hasMore`
 * no cabe en un array, y un array vacío no distingue "no hay nadie" de "hay 40, precisa
 * más". Son dos mensajes distintos en pantalla.
 *
 * `query` es el eco de la consulta ya normalizada por el servidor. Sirve para que el
 * cliente pueda descartar una respuesta que corresponde a un término viejo; react-query
 * ya lo evita por clave de caché (ver `useInviteCandidatesQuery`), pero el eco lo hace
 * verificable en un test y no depende de la librería de datos que usemos mañana.
 */
export const InviteCandidatesResponseSchema = z
  .object({
    query: z.string(),
    items: z.array(InviteCandidateSchema),
    /** true si el servidor ha recortado: la interfaz pide afinar, no pagina. */
    hasMore: z.boolean(),
  })
  .strict();
export type InviteCandidatesResponse = z.infer<typeof InviteCandidatesResponseSchema>;

/**
 * Consulta demasiado corta. El servidor responde **400** `{ code: 'query_too_short' }` y
 * NO un 200 con lista vacía, porque los dos se pintan distinto: vacío significa "no hay
 * nadie con ese nombre" y eso es mentira cuando no se ha buscado nada. El cliente además
 * no llega a preguntar (ver `MIN_QUERY_LENGTH`), así que un 400 aquí es un aviso de bug.
 */
export const CandidateSearchErrorSchema = z
  .object({
    code: z.enum(['query_too_short', 'rate_limited']),
    message: z.string().optional(),
  })
  .strict();

export class InviteCandidateSearchError extends Error {
  readonly code: z.infer<typeof CandidateSearchErrorSchema>['code'];

  constructor(code: z.infer<typeof CandidateSearchErrorSchema>['code'], message?: string) {
    super(message ?? code);
    this.name = 'InviteCandidateSearchError';
    this.code = code;
  }
}

export interface InviteCandidatesParams {
  /** Término tal cual lo escribió el entrenador. El servidor lo normaliza. */
  q: string;
  limit?: number;
  /**
   * Cancelación. La pasa react-query: cuando el término cambia, la petición en vuelo se
   * aborta. Es la mitad barata de "que una respuesta tardía no pise a una más nueva"
   * —la otra mitad, la que de verdad garantiza el orden, es la clave de caché—.
   */
  signal?: AbortSignal;
}

/**
 * GET athletes/invitations/candidates → personas a las que puedo invitar.
 *
 * Códigos:
 *   · **200** — resultados (posiblemente `items: []`, que es "no hay nadie así").
 *   · **400** `query_too_short` — menos de `MIN_QUERY_LENGTH` caracteres útiles.
 *   · **401** — sin sesión.
 *   · **403** — el usuario no puede invitar (no es entrenador). Sube tal cual: no es un
 *     estado del buscador, es que esta pantalla no debería estar abierta.
 *   · **429** `rate_limited` — límite de frecuencia (regla 6). Con `Retry-After`.
 *
 * El 400 y el 429 se traducen a `InviteCandidateSearchError` para que la vista pueda
 * decidir el texto; el resto sube tal cual — un 500 no es "escribe más letras".
 */
export async function getInviteCandidates(
  params: InviteCandidatesParams,
): Promise<InviteCandidatesResponse> {
  const searchParams: Record<string, string> = { q: params.q };
  if (params.limit) searchParams.limit = String(params.limit);

  const response = await apiClient.get('athletes/invitations/candidates', {
    searchParams,
    signal: params.signal,
    throwHttpErrors: false,
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    const parsed = CandidateSearchErrorSchema.safeParse(payload);
    if (parsed.success) throw new InviteCandidateSearchError(parsed.data.code, parsed.data.message);
    throw new Error(`athletes/invitations/candidates respondió ${response.status}`);
  }

  return InviteCandidatesResponseSchema.parse(await response.json());
}
