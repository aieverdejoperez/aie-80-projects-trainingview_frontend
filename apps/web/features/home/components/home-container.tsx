'use client';

// home-container.tsx — wiring del dashboard de inicio. Cablea el contrato
// GET home/dashboard (vía useHomeDashboardQuery) y renderiza <HomeView/>.
// Autocontenido: el saludo viene de dashboard.userName (no importa account → B1 limpio).
//
// [S2, SIKU_SPEC.md §4.2/§9.3] El banner SIKU se cablea a la fuente REAL
// (GET /api/siku/daily del siku-service, vía useSikuDailyQuery): cuando la query
// resuelve, su recomendación SOBREESCRIBE el campo `siku` del dashboard (que queda
// como passthrough/fallback). Si el servicio no responde (beta sin ANTHROPIC_API_KEY
// → 503), el widget sigue mostrando el `siku` del dashboard — cero fallo visible.
// El view no cambia: recibe el mismo shape HomeSiku de siempre.

import { useViewerRole } from '@/lib/coaching/use-viewer-role';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import type {
  HomeBusiness,
  HomeCoachAthletes,
  HomeCommunity,
  HomeMessage,
  HomeNextEvent,
  HomePerformance,
  HomeSeason,
  HomeTrainingLoad,
} from '../api/contracts/dashboard.contract';
import { useHomeDashboardQuery, useSikuDailyQuery } from '../api/queries';
import { sendSikuDailyFeedback } from '../api/siku-feedback';
import { deriveAthleteLoad, sendSikuLoad } from '../api/siku-load';
import { HomeView } from './home-view';

export interface HomeContainerProps {
  /**
   * Los mensajes que se pintan en la tarjeta del inicio.
   *
   * ENTRAN POR PROPS y no se piden aquí porque el guard B1 prohíbe que una feature
   * importe de otra: mensajería es otro dominio. Quien las junta es la capa de
   * composición (`components/home/home-con-mensajes.tsx`), igual que hace la columna del
   * muro con retos y quedadas.
   *
   * Sin la prop, la tarjeta usa lo que venga del DTO del home — que hoy es SIEMPRE vacío,
   * y el propio backend lo documenta así: «Sin módulo de mensajería: siempre vacío».
   */
  mensajes?: HomeMessage[];

  /**
   * «Tu rendimiento», por la misma razón y por la misma puerta.
   *
   * `HomeDashboardDto` no trae NINGÚN campo de rendimiento —sus dieciséis claves están
   * listadas en `components/home/rendimiento-del-home.ts`—, así que el mapper deja
   * `performance: null` y la tarjeta, que está construida entera, no se ha visto nunca. El
   * dato vive en `GET /api/v1/performance/summary`, que es otro dominio: lo junta la capa
   * de composición.
   */
  rendimiento?: HomePerformance;

  /**
   * «Carga de entrenamiento», y por tercera vez por la misma puerta.
   *
   * El backend declara `trainingLoad` en el DTO del home como `{"nullable": true}` SIN
   * forma: está el campo y no hay contrato. La serie sí existe en
   * `GET /api/v1/performance/summary` (`readiness`), que es otro dominio.
   */
  carga?: HomeTrainingLoad;
  /**
   * «Próximo evento» y «Comunidad», las dos tarjetas de la banda inferior del nodo.
   *
   * Por la misma puerta y por la misma razón que las de arriba: el mapper del dashboard
   * escribe `nextEvent: null` y `community: null` A PELO porque `HomeDashboardDto` no manda
   * ni quedadas ni retos ni clubes. Los tres existen con endpoint propio en
   * `social-training` y ya se pintan en la barra derecha del muro.
   */
  proximaQuedada?: HomeNextEvent;
  comunidad?: HomeCommunity;
  /**
   * Las fases del macrociclo, para el raíl de la tarjeta «Temporada».
   *
   * Por la misma puerta que las anteriores: el mapper escribe `phases: []` y
   * `phaseIndex: 0` a pelo porque `activeSeason` no las manda. Sí viajan en `PlanningDto`
   * (`GET season/{id}/plan/active`), y el contrato y el hook ya existen.
   */
  fases?: { phases: HomeSeason['phases']; phaseIndex: number };
  /**
   * «Negocio», la cuarta tarjeta de la columna derecha del nodo y la unica que faltaba.
   * Misma puerta que las anteriores: el mapper escribe `business: null` a pelo y el panel
   * de negocio SI existe, con su endpoint y su contrato.
   */
  negocio?: HomeBusiness;
  /** «Mis atletas», la ultima tarjeta del nodo que faltaba. Misma puerta. */
  atletas?: HomeCoachAthletes;
  /**
   * Las temporadas que existen y NO estan activas, con su accion de activar.
   *
   * No se inyectan en el panel como las demas: no son un dato de la tarjeta, son el
   * contenido del HUECO que sale cuando no hay temporada activa. Van derechas al view.
   */
  temporadasActivables?: { id: string; name: string; estado: string; activable: boolean }[];
  onActivarTemporada?: (id: string) => void;
  activandoTemporadaId?: string | null;
}

export function HomeContainer({
  mensajes,
  rendimiento,
  carga,
  proximaQuedada,
  comunidad,
  fases,
  negocio,
  atletas,
  temporadasActivables,
  onActivarTemporada,
  activandoTemporadaId,
}: HomeContainerProps = {}) {
  const { isAthlete } = useViewerRole();
  const { data: dashboard, isPending, isError, refetch } = useHomeDashboardQuery();
  const { data: daily } = useSikuDailyQuery();

  const dashboardWithDaily = useMemo(() => {
    if (!dashboard) return dashboard;

    // LOS MENSAJES, SI LOS HAY. Se sustituyen los del DTO —que llegan siempre vacíos—
    // por los hilos reales. Si la prop no viene (o mensajería todavía no ha cargado),
    // se deja lo que hubiera: la tarjeta ya sabe pintar su vacío.
    const conMensajes =
      mensajes && mensajes.length > 0 ? { ...dashboard, messages: mensajes } : dashboard;

    // Y sin `daily` no se toca SIKU, pero los mensajes ya no se pierden por el camino:
    // antes este `return` temprano descartaba todo lo demás.
    // EL RENDIMIENTO, SI LO HAY. Va ANTES del corte por `daily` a propósito: ese `return`
    // temprano ya se comió una vez los mensajes, y no vuelve a llevarse nada por delante.
    const conRendimiento = rendimiento ? { ...conMensajes, performance: rendimiento } : conMensajes;
    const conCarga = carga ? { ...conRendimiento, trainingLoad: carga } : conRendimiento;
    // Las dos de la banda inferior. Se sustituyen sólo si han llegado: mientras la consulta
    // vuela, la tarjeta se queda con el `null` del DTO y no se pinta — es preferible a
    // encender una caja vacía y rellenarla medio segundo después.
    const conQuedada = proximaQuedada ? { ...conCarga, nextEvent: proximaQuedada } : conCarga;
    const conComunidad = comunidad ? { ...conQuedada, community: comunidad } : conQuedada;
    // Las fases NO sustituyen la temporada entera: se le añaden. Sin temporada activa no hay
    // dónde ponerlas, y con ella lo demás (nombre, fecha, semana) ya venía bien del DTO.
    const conFases =
      fases && conComunidad.season
        ? {
            ...conComunidad,
            season: {
              ...conComunidad.season,
              phases: fases.phases,
              phaseIndex: fases.phaseIndex,
            },
          }
        : conComunidad;

    // OJO: los dos `return` de abajo van sobre `conComunidad`, que es el ÚLTIMO de la
    // cadena. Encadenar una inyección más y dejar el `return` apuntando a la anterior es
    // exactamente cómo este componente se comió los mensajes una vez: el código se lee
    // bien, compila, y la tarjeta sigue vacía. Cada vez que se añada una prop hay que
    // mover los dos.
    const conNegocio = negocio ? { ...conFases, business: negocio } : conFases;

    // El campo del panel se llama `coachAthletes`, no `athletes`: lo escribi mal y `tsc`
    // no lo vio porque el objeto admite claves de mas al esparcirse.
    const conAtletas = atletas ? { ...conNegocio, coachAthletes: atletas } : conNegocio;

    if (!daily) return conAtletas;
    return {
      ...conAtletas,
      siku: {
        message: daily.message,
        basis: daily.basis,
        ctaApply: daily.ctaApply,
        ctaWhy: daily.ctaWhy,
        // [F5] Ancla de feedback: solo el turno REAL de /daily la trae; con el
        // fallback mockeado del dashboard queda undefined y no se emite nada.
        turnId: daily.turn_id,
      },
    };
  }, [
    dashboard,
    daily,
    mensajes,
    rendimiento,
    carga,
    proximaQuedada,
    comunidad,
    fases,
    negocio,
    atletas,
  ]);

  // [F5, SIKU_LEARNING_SPEC.md] Pulsar la CTA del banner = señal 'accepted' del turno
  // diario (la que alimenta el candidato comunitario del pattern cache). Fire-and-
  // forget: jamás bloquea la UI. Los pulgares (kind 'rating') esperan frame de Figma
  // (v1.11: "no se inventa") — el emisor ya los soporta cuando llegue el diseño.
  const turnId = dashboardWithDaily?.siku?.turnId;
  const handleSikuApply = useCallback(() => {
    if (!turnId) return;
    sendSikuDailyFeedback({ turn_id: turnId, kind: 'accepted' });
  }, [turnId]);

  // [SIKU §9] El cliente empuja la carga que el dashboard ya calcula (Carga Crónica/Fatiga Aguda/Readiness) a
  // POST /api/siku/ingest/load — así S2/S1 razonan con carga REAL, no solo perfil+plan.
  // Fire-and-forget (no bloquea render). Una sola vez por trainingLoad resuelto: el ref
  // guarda la referencia ya empujada para no re-emitir en cada render. Si no hay carga
  // (dashboard.trainingLoad === null), no se empuja nada.
  const trainingLoad = dashboard?.trainingLoad ?? null;
  const stats = dashboard?.stats;
  const pushedLoadRef = useRef<typeof trainingLoad>(null);
  useEffect(() => {
    if (!trainingLoad || pushedLoadRef.current === trainingLoad) return;
    pushedLoadRef.current = trainingLoad;
    sendSikuLoad(deriveAthleteLoad(trainingLoad, stats));
  }, [trainingLoad, stats]);

  // Los CTA del dashboard son NAVEGACIÓN, no mutaciones: cada uno lleva a la pantalla
  // donde esa acción existe de verdad. Un botón que no va a ninguna parte es peor que
  // no tener el botón.
  const router = useLocalizedRouter();
  const handleNewSession = useCallback(() => {
    router.push(ROUTES.app.season.sessions.editor());
  }, [router]);
  const handleStartSession = useCallback(() => {
    router.push(ROUTES.app.season.sessions());
  }, [router]);
  const handleAthleteAction = useCallback(
    (_athleteId: string, action: 'adjust' | 'message') => {
      router.push(action === 'message' ? ROUTES.app.messages() : ROUTES.app.athletes());
    },
    [router],
  );
  const handleSendMessage = useCallback(() => {
    // El composer de la home es un atajo: el envío real vive en /messages, con su
    // hilo, sus adjuntos y su bandeja de salida. Llevar ahí es lo honesto.
    router.push(ROUTES.app.messages());
  }, [router]);

  return (
    <HomeView
      dashboard={dashboardWithDaily}
      loading={isPending}
      isError={isError}
      isAthlete={isAthlete}
      onRetry={() => void refetch()}
      onSikuApply={turnId ? handleSikuApply : undefined}
      onNewSession={handleNewSession}
      onStartSession={handleStartSession}
      onAthleteAction={handleAthleteAction}
      onSendMessage={handleSendMessage}
      temporadasActivables={temporadasActivables}
      onActivarTemporada={onActivarTemporada}
      activandoTemporadaId={activandoTemporadaId}
    />
  );
}
