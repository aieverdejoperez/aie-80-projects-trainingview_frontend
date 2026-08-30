// Avatar de una persona en el muro — Figma S1 (`19135:7401`).
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ES UN COMPONENTE Y NO UN `<span>` EN CADA SITIO
//
// El S1 pinta la misma cara en cuatro tamaños distintos y en tres sitios: la tira de
// momentos (46 px con anillo), la cabecera de cada publicación (36 px), los avatares
// apilados de quien ha dado ánimos (22 px con borde blanco) y la barra derecha (32 px).
// Escrito a mano en cada sitio, la MISMA persona salía de un color en un sitio y de otro
// en el de al lado, porque cada copia elegía su color por su cuenta.
//
// ─────────────────────────────────────────────────────────────────────────────
// DE DÓNDE SALE EL COLOR
//
// El contrato del muro NO trae color: `FeedAuthor` es `{ id, name, avatarUrl }`. El Figma
// da a cada persona un color distinto (morado, azul, verde, rojo, rosa…) y eso es lo que
// hace la tira legible de un vistazo.
//
// Se deriva del `id` con la misma técnica que ya usa la cabecera del editor de sesión
// (`components/sesiones/session-editor-header.tsx`): un hash estable → un tono de `oklch`.
// Estable importa: el mismo id da SIEMPRE el mismo color, en esta pantalla y en la
// siguiente. Y en `oklch` con luminosidad fija, todos los tonos salen con el mismo
// contraste contra tinta blanca — no hay que elegir tinta caso por caso.

import { cn } from '@/shared/utils/cn';

/** Tono estable a partir de una semilla. Mismo id ⇒ mismo color, siempre. */
export function colorDePersona(semilla: string): string {
  let hash = 0;
  for (const ch of semilla) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return `oklch(0.62 0.15 ${hash})`;
}

/**
 * La inicial de un nombre. UNA letra.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * POR QUE UNA Y NO DOS
 *
 * Medido contra el nodo el 30-08-2026: los avatares del S1 llevan UNA letra —«L» Laura,
 * «S» Sergi, «M» Marc, «A» Ana, «C» Clara, «T» Toni—. Las DOS letras aparecen solo cuando
 * el nombre es de un club o una entidad de dos palabras: «CP» de Club Palma.
 *
 * Aqui salia «AF» de Ana Ferrer y «MO» de Marc Oliva, y la tira entera se leia distinta:
 * dos letras en un circulo de 46 px llenan el hueco y pierden el golpe de vista que da la
 * inicial suelta. Un apellido no aporta nada cuando debajo va el nombre escrito.
 *
 * `slice(0, 2)` sobre el nombre entero daria «AN» de «Ana Ferrer», que no es una inicial:
 * es media palabra. Por eso se toman las PRIMERAS letras de cada palabra, no los caracteres.
 */
export function inicialesDe(nombre: string): string {
  const palabras = nombre.trim().split(/\s+/).filter(Boolean);
  if (palabras.length === 0) return '?';
  const primera = (palabras[0]?.[0] ?? '').toUpperCase();
  // Clubes y entidades: «Club Palma» -> «CP». Una persona -> una letra.
  const esEntidad = /^(club|equipo|team|grupo|escuela|pena)\b/i.test(nombre.trim());
  if (esEntidad && palabras.length > 1) {
    return (primera + (palabras[1]?.[0] ?? '')).toUpperCase();
  }
  return primera;
}

export interface AvatarPersonaProps {
  nombre: string;
  /** Semilla del color. El `id` del autor; si no hay, el nombre. */
  semilla?: string;
  avatarUrl?: string | null;
  /** Lado en píxeles. El Figma usa 22, 30, 32, 36 y 46. */
  size?: number;
  /** Borde blanco de los avatares apilados del S1. */
  apilado?: boolean;
  className?: string;
}

export function AvatarPersona({
  nombre,
  semilla,
  avatarUrl,
  size = 36,
  apilado = false,
  className,
}: AvatarPersonaProps) {
  // La foto real gana siempre: el color es el respaldo para quien no tiene ninguna.
  const fondo = colorDePersona(semilla ?? nombre);
  // La inicial escala con el avatar. Sin esto, la misma letra que cabe en 46 px se sale
  // en 22 px, que es el tamaño de los avatares apilados.
  const cuerpo = Math.max(8, Math.round(size * 0.38));

  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-bold leading-none text-[color:var(--color-surface)]',
        apilado && 'border-2 border-[color:var(--color-surface)]',
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: cuerpo,
        background: avatarUrl ? undefined : fondo,
      }}
      // El nombre ya lo dice el texto de al lado en todos los sitios donde se usa; repetirlo
      // aquí hace que un lector de pantalla lo lea dos veces seguidas.
      aria-hidden="true"
    >
      {avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={avatarUrl} alt="" className="size-full object-cover" loading="lazy" />
      ) : (
        inicialesDe(nombre)
      )}
    </span>
  );
}
