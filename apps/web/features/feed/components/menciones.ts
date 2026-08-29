// Menciones en un comentario — Figma S12 (`19156:8134`).
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ RESUELVE, Y DE DÓNDE SALE LA GENTE
//
// El S12 escribe los comentarios con menciones dentro —«Gracias @martiverdejo y
// @sergicosta por tirar»— y un desplegable que las sugiere al teclear `@`. Hoy el panel
// pintaba el texto en crudo: una mención se leía igual que cualquier otra palabra.
//
// La pregunta que decide si esto se puede hacer honestamente es DE DÓNDE sale la lista de
// gente. No hay endpoint de búsqueda de personas —barrido hecho: no existe—, así que
// inventar un buscador sería un campo que no busca.
//
// Pero SÍ hay una lista real y además es la buena: **quien ya está en esta conversación**.
// El autor de la publicación y quien ha comentado. Es a quien de verdad se menciona en un
// hilo, y no hace falta pedir nada a nadie. El día que exista búsqueda de personas, se
// suma; hasta entonces esto no promete de más.

/** Alguien a quien se puede mencionar. */
export interface Mencionable {
  id: string;
  nombre: string;
  /** Sin la arroba. */
  handle: string;
}

/**
 * `@` del handle a partir del nombre.
 *
 * El contrato del feed NO trae handle: `FeedAuthor` es `{ id, name, avatarUrl }`. Se deriva
 * del nombre —minúsculas, sin tildes, sin espacios— que es exactamente la forma que usa el
 * Figma (`Martí Verdejo` → `@martiverdejo`). Cuando el backend mande el handle de verdad,
 * esta función se cae y se usa el suyo: derivarlo es una apaño declarado, no un dato.
 */
export function handleDesdeNombre(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Lo que hay escrito después de la última `@` sin cerrar, o `null`.
 *
 * Se mira SOLO hasta el cursor: si no, escribir una segunda mención reabriría la primera.
 * Y se corta en cuanto hay un espacio, porque una mención no lleva espacios — sin eso, el
 * desplegable se queda abierto para siempre después de la primera arroba de la frase.
 */
export function consultaDeMencion(texto: string, cursor: number): string | null {
  const hasta = texto.slice(0, cursor);
  const arroba = hasta.lastIndexOf('@');
  if (arroba < 0) return null;

  // La arroba tiene que abrir palabra: `correo@ejemplo` no es una mención.
  const anterior = arroba > 0 ? hasta[arroba - 1] : ' ';
  if (anterior && !/\s/.test(anterior)) return null;

  const parcial = hasta.slice(arroba + 1);
  if (/\s/.test(parcial)) return null;
  return parcial;
}

/** Los mencionables que casan con lo tecleado. Máximo 5, como el Figma. */
export function sugerencias(gente: Mencionable[], consulta: string): Mencionable[] {
  const q = handleDesdeNombre(consulta);
  const casa = (p: Mencionable) =>
    q.length === 0 || p.handle.startsWith(q) || handleDesdeNombre(p.nombre).includes(q);
  return gente.filter(casa).slice(0, 5);
}

/**
 * Mete el handle elegido en el texto, sustituyendo la mención a medias.
 *
 * Devuelve también dónde queda el cursor: si no, el navegador lo manda al final y escribir
 * una mención en mitad de una frase te expulsa del sitio donde estabas.
 */
export function insertarMencion(
  texto: string,
  cursor: number,
  handle: string,
): { texto: string; cursor: number } {
  const hasta = texto.slice(0, cursor);
  const arroba = hasta.lastIndexOf('@');
  if (arroba < 0) return { texto, cursor };

  const antes = texto.slice(0, arroba);
  const despues = texto.slice(cursor);
  const insertado = `@${handle} `;
  return {
    texto: antes + insertado + despues,
    cursor: arroba + insertado.length,
  };
}

/**
 * Parte el texto en trozos, marcando cuáles son menciones.
 *
 * Se devuelven TROZOS y no HTML a propósito: pintar `dangerouslySetInnerHTML` con texto que
 * escribe otro usuario es una inyección esperando a pasar, y este texto viene entero de
 * quien comenta.
 */
export function trozosConMenciones(texto: string): Array<{ texto: string; mencion: boolean }> {
  const trozos: Array<{ texto: string; mencion: boolean }> = [];
  const re = /(^|\s)(@[a-z0-9_]+)/gi;
  let ultimo = 0;
  let m: RegExpExecArray | null = re.exec(texto);
  while (m !== null) {
    // Los dos grupos existen siempre que haya match —el patron no los declara opcionales—
    // pero el tipo de `RegExpExecArray` es `string[]` indexado, asi que hay que decirlo.
    const espacio = m[1] ?? '';
    const arroba = m[2] ?? '';
    const inicio = m.index + espacio.length;
    if (inicio > ultimo) trozos.push({ texto: texto.slice(ultimo, inicio), mencion: false });
    trozos.push({ texto: arroba, mencion: true });
    ultimo = inicio + arroba.length;
    m = re.exec(texto);
  }
  if (ultimo < texto.length) trozos.push({ texto: texto.slice(ultimo), mencion: false });
  return trozos;
}

/** Las cinco respuestas rápidas del Figma S12. */
export const RESPUESTAS_RAPIDAS = [
  'Máquina',
  'Bien ahí',
  'Qué envidia',
  'Nos vemos el sábado',
  'Ese PR',
] as const;
