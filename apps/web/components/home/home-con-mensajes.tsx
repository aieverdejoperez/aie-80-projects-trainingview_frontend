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

import { useAthletesQuery } from '@/features/athletes';
import { useBusinessDashboardQuery } from '@/features/business/dashboard';
import { HOME_DASHBOARD_QUERY_KEY, HomeContainer, useHomeDashboardQuery } from '@/features/home';
import { useThreadsQuery } from '@/features/messaging';
import { usePerformanceQuery } from '@/features/performance';
import {
  useActivePlanQuery,
  useSeasonListQuery,
  useSetSeasonStatusMutation,
} from '@/features/planning/seasons';
import { useTrainingChallengesQuery } from '@/features/social-training/challenges';
import { useTrainingEventsQuery } from '@/features/social-training/events';
import { useTrainingGroupsQuery } from '@/features/social-training/groups';
import { useViewerRole } from '@/lib/coaching/use-viewer-role';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { useDict } from '@/lib/i18n/provider';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { atletasDelInicio } from './atletas-del-home';
import { cargaDelInicio } from './carga-del-home';
import { comunidadDelInicio } from './comunidad-del-home';
import { fasesDeLaTemporada } from './fases-de-la-temporada';
import { mensajesDelInicio } from './mensajes-del-home';
import { negocioDelInicio } from './negocio-del-home';
import { proximaQuedadaDelInicio } from './proxima-quedada-del-home';
import { rendimientoDelInicio } from './rendimiento-del-home';
import { temporadasActivables } from './temporadas-del-home';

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

  // «NEGOCIO», la cuarta tarjeta de la columna derecha del nodo (`19681:28624`) y la unica
  // que faltaba. `dashboard.mapper.ts` escribe `business: null` a pelo porque el DTO del
  // home no manda facturacion; el panel de negocio SI existe y trae lo que la tarjeta pide.
  //
  // AQUI HABIA UN COMENTARIO QUE DECIA: «un atleta no tiene negocio: la consulta devuelve
  // vacio o falla, asi que no hace falta preguntar por el rol aqui». **Era falso, y medido.**
  // `useBusinessDashboardQuery` no tiene `enabled` y su handler de MSW contesta 200 con
  // facturacion inventada sin mirar quien pregunta: el deportista veia el negocio de otro.
  // Ahora el rol se pregunta, y se pregunta en el helper para que se pueda probar sin montar
  // media pantalla.
  // `isCoach` ya lo resolvia `useViewerRole` y nadie lo consumia en esta capa.
  const { isCoach: esEntrenador } = useViewerRole();
  const panelDeNegocio = useBusinessDashboardQuery();
  const negocio = negocioDelInicio(panelDeNegocio.data, esEntrenador);

  // «MIS ATLETAS», la ultima tarjeta del nodo que faltaba. El plan la daba por imposible
  // —«el DTO del home no tiene athletes»— y `GET athletes` existe con su hook hecho.
  const listaDeAtletas = useAthletesQuery();
  const atletas = atletasDelInicio(listaDeAtletas.data?.athletes, esEntrenador);

  // LA TEMPORADA QUE TIENES Y NO ESTA ACTIVA.
  //
  // El inicio solo pinta la que este en `activa` y una recien creada nace en `borrador`, asi
  // que se puede tener una temporada hecha y ver un hueco. Hasta hoy ese hueco decia «abrela
  // y activala» y ESA ACCION NO EXISTIA en ninguna pantalla: el endpoint, el contrato y el
  // hook estaban escritos y ni un solo `.tsx` los llamaba.
  //
  // Aqui es donde planning y home se juntan, que es exactamente para lo que existe esta
  // carpeta. La consulta comparte `queryKey` con la que ya hidrata el selector de temporada
  // de la barra superior, asi que en la practica sale de la cache.
  const listaDeTemporadas = useSeasonListQuery();
  const [activandoTemporadaId, setActivandoTemporadaId] = useState<string | null>(null);
  // AL ACTIVAR HAY QUE RECARGAR TAMBIEN EL PANEL DEL INICIO, no solo la lista.
  //
  // La mutacion invalida `SEASON_LIST_KEY` ella sola, y con eso la tarjeta de aqui se
  // actualizaria... para seguir diciendo que no hay temporada activa. Quien decide que
  // temporada pinta el inicio es el BACKEND (`GetTrainingOverview`), y eso llega por
  // `home/dashboard`, que es otra consulta. Sin esta linea se pulsa «Activar», la peticion
  // sale bien, y la pantalla no cambia hasta que alguien recargue: el fallo exacto del rsvp
  // de las quedadas, otra vez.
  const clienteDeConsultas = useQueryClient();
  const activarTemporada = useSetSeasonStatusMutation({
    onSuccess: () => {
      void clienteDeConsultas.invalidateQueries({ queryKey: HOME_DASHBOARD_QUERY_KEY });
    },
  });
  const sinActivar = temporadasActivables(
    listaDeTemporadas.data?.seasons.map((t) => ({
      id: t.id,
      name: t.name,
      status: t.status,
    })),
  );

  return (
    <HomeContainer
      mensajes={mensajes}
      rendimiento={rendimiento}
      carga={carga}
      proximaQuedada={proximaQuedada}
      comunidad={comunidad}
      fases={fases}
      negocio={negocio}
      atletas={atletas}
      temporadasActivables={sinActivar}
      activandoTemporadaId={activandoTemporadaId}
      onActivarTemporada={(id) => {
        setActivandoTemporadaId(id);
        activarTemporada.mutate(
          { id, status: 'activa' },
          { onSettled: () => setActivandoTemporadaId(null) },
        );
      }}
    />
  );
}
