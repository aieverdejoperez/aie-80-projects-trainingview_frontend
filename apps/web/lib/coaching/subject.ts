// subject.ts — QUIÉN se está mirando en temporada, calendario y sesión.
//
// EL PROBLEMA
// Hasta ahora las tres pantallas asumían "el usuario autenticado". El store de
// temporadas está indexado por `ownerUserId`, así que la app literalmente no sabía
// representar "la temporada de otra persona". Un entrenador con 24 atletas sólo
// podía ver la suya.
//
// LA DECISIÓN: EL SUJETO VIVE EN LA URL, NO EN UN STORE
// `?athlete=<id>` o `?group=<id>` sobre `/season/<slug>/…`. Con estado en memoria
// nada más: recargar pierde el contexto, atrás/adelante no funciona y no se puede
// pasar un enlace a nadie ("mira la semana de Ana"). Con la URL, las tres cosas
// salen gratis y además el día que esto se renderice en servidor sigue valiendo.
//
// Sin parámetro = el propio usuario. Es el caso del atleta, que no tiene carril, y
// el del entrenador mirando su propia planificación.
//
// El tipo `SubjectKind` es el MISMO vocabulario que ya usa
// `features/athletes/api/contracts/athlete-week.contract.ts` (`'athlete' | 'group'`):
// no se inventa un segundo lenguaje para decir lo mismo.

import { isEntityMatchSlug } from '@/lib/slug/entity-slug';

/** A quién pertenece lo que se está viendo. */
export type SubjectKind = 'self' | 'athlete' | 'group';

export type Subject =
  /** El usuario autenticado. No lleva parámetros en la URL. */
  | { kind: 'self' }
  /** Un atleta del roster del entrenador. */
  | { kind: 'athlete'; id: string }
  /** Un grupo entero: la vista agrega a todos sus miembros. */
  | { kind: 'group'; id: string };

export const SELF: Subject = { kind: 'self' };

/** Nombre de los parámetros. En un solo sitio para que no se escriban a mano. */
export const SUBJECT_PARAM = {
  athlete: 'athlete',
  group: 'group',
} as const;

/**
 * Lee el sujeto de los parámetros de búsqueda.
 *
 * Si llegan los dos (URL manipulada a mano, o un enlace viejo), manda `athlete`:
 * es el caso más específico y el que el usuario esperaría ver.
 */
export function readSubject(params: URLSearchParams | null | undefined): Subject {
  if (!params) return SELF;
  const athleteId = params.get(SUBJECT_PARAM.athlete);
  if (athleteId) return { kind: 'athlete', id: athleteId };
  const groupId = params.get(SUBJECT_PARAM.group);
  if (groupId) return { kind: 'group', id: groupId };
  return SELF;
}

/**
 * Devuelve los search params que representan un sujeto, PRESERVANDO el resto.
 *
 * Conservar los demás parámetros no es un detalle: la vista de calendario lleva su
 * rango y su modo ahí, y perderlos al cambiar de atleta devolvería al usuario a la
 * semana de hoy cada vez que pulsa una cara.
 */
export function writeSubject(current: URLSearchParams, subject: Subject): URLSearchParams {
  const next = new URLSearchParams(current);
  next.delete(SUBJECT_PARAM.athlete);
  next.delete(SUBJECT_PARAM.group);
  if (subject.kind === 'athlete') next.set(SUBJECT_PARAM.athlete, subject.id);
  if (subject.kind === 'group') next.set(SUBJECT_PARAM.group, subject.id);
  return next;
}

/** Construye el href de un pathname con el sujeto aplicado. */
export function subjectHref(pathname: string, current: URLSearchParams, subject: Subject): string {
  const qs = writeSubject(current, subject).toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** ¿Son el mismo sujeto? Para marcar el seleccionado sin comparar a mano. */
export function isSameSubject(a: Subject, b: Subject): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'self' || b.kind === 'self') return true;
  return isEntityMatchSlug((a as { id: string }).id, (b as { id: string }).id);
}

/**
 * Id del sujeto para las queries, o `null` si es el propio usuario.
 * Las queries reciben `null` y caen a su comportamiento de siempre.
 */
export function subjectId(subject: Subject): string | null {
  return subject.kind === 'self' ? null : subject.id;
}

/**
 * Nombre de los parámetros con los que el sujeto viaja al BACKEND.
 *
 * No son los mismos que los de la URL de la app (`athlete` / `group`): la URL es
 * para personas —corta y legible— y la query de red es para el backend, que ya
 * llama `athleteId` a esto en `GET training-sessions` (sessions.contract.ts). Se
 * respeta el nombre que el backend ya usa en vez de imponerle el de la URL.
 */
export const SUBJECT_QUERY_PARAM = {
  athlete: 'athleteId',
  group: 'groupId',
} as const;

/**
 * Sujeto → parámetros de consulta para el backend.
 *
 * `self` devuelve el objeto VACÍO, y eso es la garantía de que el caso de siempre
 * —el atleta, y el entrenador mirando lo suyo— sigue emitiendo exactamente la
 * misma petición que antes de que existiera el sujeto: sin parámetro no hay
 * cambio de comportamiento posible.
 */
export function subjectSearchParams(subject: Subject = SELF): Record<string, string> {
  if (subject.kind === 'athlete') return { [SUBJECT_QUERY_PARAM.athlete]: subject.id };
  if (subject.kind === 'group') return { [SUBJECT_QUERY_PARAM.group]: subject.id };
  return {};
}

/**
 * Fragmento ESTABLE del sujeto para las query keys de react-query.
 *
 * Es obligatorio que el sujeto forme parte de la clave: sin él, cambiar de atleta
 * reusa la caché del anterior y la pantalla enseña, en silencio, la planificación
 * de otra persona. Un string plano y no el objeto porque la clave se compara por
 * valor y así se lee de un vistazo en las devtools.
 */
export function subjectKey(subject: Subject | undefined | null): string {
  if (!subject || subject.kind === 'self') return 'self';
  return `${subject.kind}:${subject.id}`;
}
