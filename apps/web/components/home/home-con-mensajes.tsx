'use client';

// El inicio, con los mensajes de verdad.
//
// ─────────────────────────────────────────────────────────────────────────────
// QUÉ JUNTA, Y POR QUÉ AQUÍ
//
// La tarjeta «Mensajes» del inicio está construida entera —filtros, contador de sin leer,
// composer— y NUNCA enseñaba nada. No es un fallo de la tarjeta: `dashboard.messages` sale
// del DTO del home, y el backend lo documenta con estas palabras
// (`HomeDashboardEndpoints.cs:82-83`):
//
//     // Sin módulo de mensajería: siempre vacío.
//
// Pero mensajería SÍ existe como módulo, con endpoints reales y con `messaging` declarado
// en `real-app-modules.ts`. El dato existe: sólo que no viaja por donde la tarjeta lo
// esperaba.
//
// Este componente es el empalme, y vive en `components/` porque el guard B1 prohíbe que
// `features/home` importe de `features/messaging` — con razón, son dos dominios. Es el
// mismo patrón que `components/social/columna-del-muro.tsx`.

import { HomeContainer } from '@/features/home';
import { useThreadsQuery } from '@/features/messaging';
import { mensajesDelInicio } from './mensajes-del-home';

export function HomeConMensajes() {
  // SIN `enabled` NI CONDICIONES: la consulta de hilos ya vive en toda la aplicación (la
  // campana de mensajes de la barra superior la usa), así que aquí no añade una petición
  // nueva — comparte `queryKey` y sale de la caché.
  const hilos = useThreadsQuery();

  // Mientras carga o si falla, NO se pasa nada: la tarjeta se queda con lo que traiga el
  // DTO y pinta su propio vacío. Meter una lista a medias sería peor que esperar.
  const mensajes = hilos.data ? mensajesDelInicio(hilos.data) : undefined;

  return <HomeContainer mensajes={mensajes} />;
}
