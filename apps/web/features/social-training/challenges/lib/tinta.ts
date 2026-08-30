// Qué tinta va encima de un color que no controlamos.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ ESTO NO SE DECIDE A OJO
//
// La cabecera de un reto patrocinado (`19150:7957`) se pinta con el DEGRADADO DE LA MARCA,
// que viaja en el contrato. En el Figma los dos ejemplos son oscuros —naranja quemado y
// verde azulado— y el texto va en blanco. Pero el color lo pone un tercero: en cuanto una
// marca traiga un amarillo o un lima corporativo, el blanco encima deja de leerse y nadie
// se entera, porque no hay ningún error que mirar.
//
// Se mide el contraste real contra el extremo IZQUIERDO del degradado, que es donde caen el
// cuadro de iniciales y el nombre, y se elige blanco o tinta oscura. La razón de contraste
// se calcula con `contraste()` de `shared/sports-catalog`, que ya existía: un hecho vive en
// un sitio, y ese ya tiene sus pruebas.

import {
  TINTA_DE_BALDOSA as BLANCO,
  TINTA_OSCURA as OSCURO,
  contraste,
} from '@/shared/sports-catalog/baldosa-de-deporte';

/** WCAG AA para texto pequeño. Los rótulos de esa cabecera son de 9 y 12 px. */
const MINIMO = 4.5;

export interface TintaElegida {
  /** Para el nombre de la marca, que va en negrita. */
  fuerte: string;
  /** Para «Patrocinado» / «Evento oficial», que va en secundario. */
  suave: string;
}

/**
 * La tinta que se lee encima de `fondo`.
 *
 * Si NINGUNA de las dos llega al mínimo —un color a medio camino, como un gris medio—, se
 * devuelve la que MÁS contraste da: es lo mejor disponible, y peor que eso sería elegir la
 * peor de las dos por tener una regla más simple.
 */
export function tintaSobre(fondo: string): TintaElegida {
  const conBlanco = contraste(BLANCO, fondo);
  const conOscuro = contraste(OSCURO, fondo);

  const gana = conBlanco >= MINIMO || conBlanco >= conOscuro ? BLANCO : OSCURO;

  return {
    fuerte: gana,
    // El secundario baja opacidad, no cambia de color: mezclar dos tintas sobre un
    // degradado da dos contrastes distintos en la misma caja.
    suave: gana === BLANCO ? 'rgba(255,255,255,0.85)' : 'rgba(26,28,29,0.72)',
  };
}
