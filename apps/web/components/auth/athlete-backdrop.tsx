'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

// Fondo de las pantallas de acceso: un retrato de atleta distinto en cada visita.
//
// Antes era una sola foto fija (`auth-hero-performance.jpg`) en las cuatro posiciones —
// móvil y escritorio de login y de registro—, así que quien entraba dos veces veía
// exactamente lo mismo. Ahora hay doce y se elige una al azar.
//
// ───────────────────────────────────────────────────────────────────────────────
// LOS DOS FALLOS QUE TENÍA ESTO, Y CÓMO SE MIDIERON
//
// Cada pantalla de acceso monta DOS veces este componente: una para móvil (anclada
// arriba, `lg:hidden`) y otra para el panel del hero (`hidden lg:block`). Las dos están
// siempre en el DOM; solo las separa el CSS.
//
// 1. DOS FOTOS DISTINTAS A LA VEZ. Cada instancia tenía su propio `useState` y su propio
//    `useEffect`, así que cada una sorteaba su índice por separado. Medido cargando
//    `/es/auth/login` seis veces y leyendo los `src` del DOM: en las SEIS salían dos
//    ficheros distintos (`trail-01` + `piraguismo-02`, `gimnasio-02` + `ciclismo-01`…).
//    Al cruzar el breakpoint, o mientras el layout se asienta, se ven las dos.
//
// 2. EL SALTO. El estado arrancaba en `useState(0)`, así que el primer pintado del cliente
//    era SIEMPRE `running-01`, y el efecto lo cambiaba después por el sorteado. Dos
//    fotos seguidas en el mismo sitio: eso es el salto. El comentario que había aquí
//    decía «el cambio no se ve»; era falso.
//
// CÓMO SE ARREGLA
//
// · El sorteo ocurre UNA VEZ por carga de página, en `retratoDeEstaVisita()`, y se guarda
//   en un módulo. Las dos instancias montan en el mismo commit de React: la primera que
//   pregunta lo sortea y la segunda lee lo mismo. No pueden discrepar.
// · No se pinta NADA hasta tener el retrato elegido. Antes había un primer pintado con
//   `running-01` que luego se sustituía; ahora la foto aparece una sola vez y ya es la
//   definitiva. Es decoración al 10 % de opacidad, así que un frame sin ella no se nota;
//   una foto cambiando por otra, sí.
// · Las dos instancias piden el MISMO `sizes`, no `50vw` una y `100vw` la otra. Con el
//   mismo `src` y el mismo `sizes`, `next/image` genera la misma URL y el navegador la
//   descarga una vez en vez de dos. El breakpoint vive en el propio `sizes` —que es una
//   media query— y no se duplica en JavaScript, donde se quedaría desincronizado del CSS
//   en cuanto alguien tocase el `lg` de Tailwind.
//
// EL CATÁLOGO NO SE REPLICA
//
// Los ficheros se llaman por deporte, así que una lista plana de rutas metería el
// vocabulario del catálogo deportivo escrito a mano y la bloquearía
// `scripts/audit-catalog-literals.mjs` (ADR 2026-07-006). Se declara como MAPA INDEXADO
// POR `code`, que es la forma que ese guard admite explícitamente: lo que el frontend
// pone aquí es cuántos retratos hay de cada disciplina, no la decisión de qué deportes
// existen.

/** `code` del catálogo → cuántos retratos hay en `public/athletes/<code>-NN.png`. */
const RETRATOS_POR_CODE: Record<string, number> = {
  running: 2,
  ciclismo: 2,
  natacion: 2,
  gimnasio: 2,
  piraguismo: 2,
  triatlon: 1,
  trail: 1,
};

/**
 * Las doce rutas, derivadas del mapa. Nunca escritas a mano.
 *
 * Se devuelve como TUPLA NO VACÍA y no como `string[]`: el proyecto compila con
 * `noUncheckedIndexedAccess`, así que `lista[0]` sería `string | undefined` y `<Image>`
 * no acepta un `src` opcional. Con la tupla, el primer elemento es `string` de verdad y
 * no hace falta un cast que tape el hueco en vez de cerrarlo.
 */
function construirRetratos(): readonly [string, ...string[]] {
  const lista = Object.entries(RETRATOS_POR_CODE).flatMap(([code, n]) =>
    Array.from({ length: n }, (_, i) => `/athletes/${code}-0${i + 1}.png`),
  );
  const [primera, ...resto] = lista;
  if (!primera) throw new Error('RETRATOS_POR_CODE no puede quedarse vacío');
  return [primera, ...resto];
}

const RETRATOS = construirRetratos();

/**
 * El retrato de ESTA carga de página, compartido por todas las instancias.
 *
 * Vive en el módulo a propósito: un `useState` por instancia es justo lo que hacía que el
 * móvil y el escritorio enseñaran fotos distintas. Un módulo se evalúa una vez por
 * documento, así que al navegar a otra pantalla de acceso dentro de la misma sesión se
 * conserva —que es lo deseable: la foto no debe bailar al ir de login a registro— y en
 * una recarga se vuelve a sortear.
 */
let retratoElegido: string | null = null;

function retratoDeEstaVisita(): string {
  if (retratoElegido === null) {
    retratoElegido = RETRATOS[Math.floor(Math.random() * RETRATOS.length)] ?? RETRATOS[0];
  }
  return retratoElegido;
}

/**
 * `sizes` idéntico en las dos variantes, con el breakpoint `lg` de Tailwind (64rem).
 *
 * No es un detalle de rendimiento: si una pide `50vw` y otra `100vw`, `next/image` genera
 * dos URLs distintas del mismo fichero y el navegador se descarga las dos.
 */
const SIZES_RETRATO = '(min-width: 64rem) 50vw, 100vw';

export interface AthleteBackdropProps {
  /** `mobile` usa alto fijo y ancla arriba; `desktop` rellena el panel del hero. */
  variant: 'mobile' | 'desktop';
  className: string;
}

export function AthleteBackdrop({ variant, className }: AthleteBackdropProps) {
  // `null` hasta montar: no se pinta una foto de relleno que luego haya que sustituir.
  const [src, setSrc] = useState<string | null>(null);
  const [pintada, setPintada] = useState(false);

  useEffect(() => {
    setSrc(retratoDeEstaVisita());
  }, []);

  if (!src) return null;

  // `alt` vacío y `aria-hidden` a propósito: es decoración. Describir un fondo al 10 % de
  // opacidad solo añade ruido a quien usa lector de pantalla.
  //
  // La opacidad va en `style` y no en una clase porque tiene que GANARLE a la del que nos
  // llama, que trae `opacity-10` en su `className`. Arranca en 0 y, cuando el fichero ya
  // está descargado (`onLoad`), se quita el estilo: entonces manda la clase y el navegador
  // hace la transición de 0 a ese 10 %. Sin esto la foto entra de golpe al hidratar, que
  // es el otro tirón que se veía.
  const comunes = {
    src,
    alt: '',
    'aria-hidden': true as const,
    priority: true,
    sizes: SIZES_RETRATO,
    className,
    onLoad: () => setPintada(true),
    style: pintada
      ? { transition: 'opacity 600ms ease-out' }
      : { opacity: 0, transition: 'opacity 600ms ease-out' },
    'data-component-id': 'CMP-AUTH-AthleteBackdrop',
  };

  if (variant === 'desktop') {
    return <Image {...comunes} fill />;
  }
  return <Image {...comunes} width={480} height={600} />;
}
