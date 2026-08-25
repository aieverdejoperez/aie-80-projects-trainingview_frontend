'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

// Fondo de las pantallas de acceso: un retrato de atleta distinto en cada visita.
//
// Antes era una sola foto fija (`auth-hero-performance.jpg`) en las cuatro posiciones —
// móvil y escritorio de login y de registro—, así que quien entraba dos veces veía
// exactamente lo mismo. Ahora hay doce y se elige una al azar.
//
// POR QUÉ EL AZAR OCURRE DESPUÉS DE MONTAR Y NO EN EL SERVIDOR
//
// Si `Math.random()` se ejecuta al renderizar, el servidor elige una foto y el cliente
// elige otra, y React lanza un error de hidratación. Así que se pinta SIEMPRE la misma en
// el servidor y se sortea en el primer efecto, ya en el navegador. El cambio no se ve: la
// imagen va al 10 % de opacidad y en escala de grises, es un fondo.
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

export interface AthleteBackdropProps {
  /** `mobile` usa alto fijo y ancla arriba; `desktop` rellena el panel del hero. */
  variant: 'mobile' | 'desktop';
  className: string;
  sizes?: string;
}

export function AthleteBackdrop({ variant, className, sizes }: AthleteBackdropProps) {
  // Índice 0 en el servidor y en el primer pintado del cliente: idénticos, sin desajuste.
  const [indice, setIndice] = useState(0);

  useEffect(() => {
    setIndice(Math.floor(Math.random() * RETRATOS.length));
  }, []);

  const src = RETRATOS[indice] ?? RETRATOS[0];

  // `alt` vacío y `aria-hidden` a propósito: es decoración. Describir un fondo al 10 % de
  // opacidad solo añade ruido a quien usa lector de pantalla.
  const comunes = {
    src,
    alt: '',
    'aria-hidden': true as const,
    priority: true,
    className,
    'data-component-id': 'CMP-AUTH-AthleteBackdrop',
  };

  if (variant === 'desktop') {
    return <Image {...comunes} fill sizes={sizes ?? '50vw'} />;
  }
  return <Image {...comunes} width={480} height={600} sizes={sizes ?? '100vw'} />;
}
