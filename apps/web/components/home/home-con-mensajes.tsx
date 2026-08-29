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

import { HomeContainer, useHomeDashboardQuery } from '@/features/home';
import { useThreadsQuery } from '@/features/messaging';
import { usePerformanceQuery } from '@/features/performance';
import { useActivePlanQuery } from '@/features/planning/seasons';
import { useTrainingChallengesQuery } from '@/features/social-training/challenges';
import { useTrainingEventsQuery } from '@/features/social-training/events';
import { useTrainingGroupsQuery } from '@/features/social-training/groups';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { useDict } from '@/lib/i18n/provider';
import { cargaDelInicio } from './carga-del-home';
import { comunidadDelInicio } from './comunidad-del-home';
import { fasesDeLaTemporada } from './fases-de-la-temporada';
import { mensajesDelInicio } from './mensajes-del-home';
import { proximaQuedadaDelInicio } from './proxima-quedada-del-home';
import { rendimientoDelInicio } from './rendimiento-del-home';

export function HomeConMensajes() {
  const t = useDict(HOME_DICTIONARIES);
  // SIN `enabled` NI CONDICIONES: la consulta de hilos ya vive en toda la aplicación (la
  // campana de mensajes de la barra superior la usa), así que aquí no añade una petición
  // nueva — comparte `queryKey` y sale de la caché.
  const hilos = useThreadsQuery();

  // Mientras carga o si falla, NO se pasa nada: la tarjeta se queda con lo que traiga el
  // DTO y pinta su propio vacío. Meter una lista a medias sería peor que esperar.
  const mensajes = hilos.data ? mensajesDelInicio(hilos.data) : undefined;

  // «Tu rendimiento», por la misma puerta y por la misma razón: la tarjeta está construida
  // entera y `HomeDashboardDto` no trae ni un campo de rendimiento, así que el mapper deja
  // `performance: null`. El dato vive en `GET /api/v1/performance/summary`.
  const resumen = usePerformanceQuery();
  const rendimiento = rendimientoDelInicio(resumen.data, {
    marksLabel: t.performance_marks_label,
    zonesLabel: t.performance_zones_label,
    note: (suave, duro) =>
      t.performance_zones_note.replace('{suave}', String(suave)).replace('{duro}', String(duro)),
  });

  // «Carga de entrenamiento», del mismo resumen: `readiness` son las tres curvas que la
  // tarjeta pinta. No cuesta otra petición — es la misma `queryKey`.
  const carga = cargaDelInicio(resumen.data, t.load_range_label);

  // LA BANDA INFERIOR, por la misma puerta. `dashboard.mapper.ts` escribe `nextEvent: null`
  // y `community: null` a pelo porque `HomeDashboardDto` no manda ni quedadas ni retos ni
  // clubes — el compositor del backend devuelve periodo, semana, temporada, objetivos,
  // entrenador e integraciones, y nada más. Los tres SÍ existen en `social-training`, y la
  // prueba de que el dato llega es que la barra derecha del muro ya los pinta.
  //
  // Las tres consultas comparten `queryKey` con las pantallas de social, así que en la
  // mayoría de las visitas salen de la caché y no cuestan una petición nueva.
  const quedadas = useTrainingEventsQuery();
  const retos = useTrainingChallengesQuery();
  const grupos = useTrainingGroupsQuery();

  const proximaQuedada = proximaQuedadaDelInicio(quedadas.data?.items);
  const comunidad = comunidadDelInicio(retos.data?.items, grupos.data?.items);

  // LAS FASES DE LA TEMPORADA. El plan las tenía apuntadas como bloqueadas en el backend, y
  // al medirlo resultó falso: `activeSeason` no las manda, cierto, pero `MacrocycleDto` sí
  // existe —con nombre y fechas, que es todo lo que el raíl necesita— y viaja en
  // `PlanningDto`. El contrato y el hook ya estaban hechos.
  //
  // Hace falta el id de la temporada, y ése está en el dashboard. Se vuelve a pedir aquí
  // sabiendo que NO cuesta una petición: `useHomeDashboardQuery` comparte `queryKey` con la
  // que ya lanza `HomeContainer`, así que sale de la caché. Y `useActivePlanQuery` lleva su
  // propio `enabled: Boolean(seasonId)`, así que sin temporada activa no pide nada.
  // `useHomeDashboardQuery` devuelve el panel YA MAPEADO, no el DTO: el id de la temporada
  // está en `season.id`, no en `activeSeason.seasonId`. Lo intenté con el nombre del DTO y
  // `tsc` lo cazó al vuelo — de los errores baratos, éste es de los buenos.
  const panel = useHomeDashboardQuery();
  const planActivo = useActivePlanQuery(panel.data?.season?.id ?? '');
  const fases = fasesDeLaTemporada(planActivo.data?.macrocycles);

  return (
    <HomeContainer
      mensajes={mensajes}
      rendimiento={rendimiento}
      carga={carga}
      proximaQuedada={proximaQuedada}
      comunidad={comunidad}
      fases={fases}
    />
  );
}
