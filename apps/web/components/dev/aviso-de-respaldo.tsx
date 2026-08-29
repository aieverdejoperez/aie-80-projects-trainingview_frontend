'use client';

// Aviso EN PANTALLA de que algo se está sirviendo del fixture. Sólo en desarrollo.
//
// ─────────────────────────────────────────────────────────────────────────────
// POR QUÉ EXISTE
//
// `respaldoDeDesarrollo()` ya avisaba por consola, y no sirvió. Medido esta semana: los
// cinco ficheros de handlers MSW de social-training existían y NINGUNO estaba registrado
// —`socialTrainingHandlers` era un array vacío—, así que las cinco pantallas llevaban
// quién sabe cuánto enseñando datos de mentira. El aviso salía en cada carga y nadie lo
// vio, porque nadie mira la consola cuando la pantalla se ve bien.
//
// Es la tercera vez esta semana que un fallo de esta clase se lee como éxito: los siete
// handlers de atletas comentados en bloque, dos suites de tests que no transpilaban, y
// esto. Lo que cambia el resultado no es una lección escrita, es un freno que se ve.
//
// ─────────────────────────────────────────────────────────────────────────────
// LO QUE ESTE AVISO NO HACE, A PROPÓSITO
//
//   · NO se pinta en producción. `process.env.NODE_ENV` se compara en tiempo de
//     compilación, así que en el build de producción este componente se queda vacío y el
//     empaquetador se lleva el resto por delante.
//   · NO bloquea nada. Es una etiqueta en una esquina, no un modal: quien está
//     desarrollando contra el fixture a propósito tiene que poder seguir trabajando.
//   · NO se puede cerrar. Cerrarlo sería volver al `console.warn` que ya no funcionó.

import { useSyncExternalStore } from 'react';

import {
  endpointsConRespaldo,
  suscribirseAlRespaldo,
} from '@/features/social-training/api/respaldo-de-desarrollo';

/** En el servidor no hay nada que avisar: el registro vive en el cliente. */
const VACIO: readonly string[] = [];

export function AvisoDeRespaldo() {
  const caidos = useSyncExternalStore(suscribirseAlRespaldo, endpointsConRespaldo, () => VACIO);

  if (process.env.NODE_ENV === 'production') return null;
  if (caidos.length === 0) return null;

  return (
    <output
      data-component-id="CMP-DEV-AvisoDeRespaldo"
      aria-live="polite"
      // Arriba de la burbuja de las devtools de Next, que se pone en la esquina de abajo a la
      // izquierda en desarrollo y tapaba la mitad del aviso.
      className="fixed bottom-20 left-3 z-[100] flex max-w-[min(92vw,380px)] flex-col gap-1 rounded-[var(--radius-lg)] border border-[color:var(--color-warn-strong)] bg-[color:var(--color-warn-soft)] px-3 py-2 shadow-lg"
    >
      <span className="text-2xs font-bold uppercase tracking-wide text-[color:var(--color-warn-strong)]">
        Datos de mentira en pantalla
      </span>
      <span className="text-2xs leading-snug text-[color:var(--color-text-strong)]">
        {caidos.length === 1
          ? `«${caidos[0]}» ha fallado y se está sirviendo su fixture.`
          : `${caidos.length} endpoints han fallado y se están sirviendo sus fixtures: ${caidos.join(', ')}.`}{' '}
        En producción esto sería el estado de error de la pantalla.
      </span>
    </output>
  );
}
