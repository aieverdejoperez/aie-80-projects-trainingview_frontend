'use client';

// figma-frame: /home
// home-view.tsx — visual PURO del dashboard de INICIO del entrenador.
// Figma 19681:28040 "INICIO · Entrenador (mix completo)".
//
// Medidas tomadas del frame, NO a ojo: contenido 1368 con padding 36 · KPIs 5×260
// con gap 16 · rejilla 898 + 24 + 446 · banda inferior 437 + 24 + 437 + 24 + 446 ·
// tarjetas con padding 18/20 y cabecera separada 16 del cuerpo.
//
// Reglas de color que respeta:
//   · La lima es marca y ACCIÓN (CTA principal, "hoy", progreso). Nunca dato suelto.
//   · Las variaciones al alza van en verde de éxito, no en lima.
//   · Las zonas usan su propia rampa `--color-zone-1…5` de theme.css.
//   · El color del deporte viene del catálogo y tiñe avatares y píldoras de deporte.
// NO importa api/ (guard B8): los tipos llegan por home-view-props (B10).

import { Icon } from '@/components/ui/icon';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { Button, Text } from '@/shared/ui';
import type { HomeViewProps } from './home-view-props';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

import { TarjetaVacia } from './inicio/_piezas';
import { TemporadasSinActivar } from './inicio/temporadas-sin-activar';
import { BusinessCard } from './inicio/business-card';
import { CoachAthletesCard } from './inicio/coach-athletes-card';
import { CommunityCard } from './inicio/community-card';
import { DevicesStrip } from './inicio/devices-strip';
import { FeedCard } from './inicio/feed-card';
import { Hero } from './inicio/hero';
import { HomeSkeleton } from './inicio/home-skeleton';
import { KpiStrip } from './inicio/kpi-strip';
import { MessagesCard } from './inicio/messages-card';
import { NextEventCard } from './inicio/next-event-card';
import { ObjectivesCard } from './inicio/objectives-card';
import { OnboardingCard } from './inicio/onboarding-card';
import { PerformanceCard } from './inicio/performance-card';
import { SeasonCard } from './inicio/season-card';
import { SikuBar } from './inicio/siku-bar';
import { TodayScheduleCard } from './inicio/today-schedule-card';
import { TodaySessionCard } from './inicio/today-session-card';
import { TrainingLoadCard } from './inicio/training-load-card';
import { WeekCard } from './inicio/week-card';

export function HomeView(props: HomeViewProps) {
  const { dashboard, loading, isError, onRetry } = props;
  if (loading) return <HomeSkeleton />;

  if (isError || !dashboard) {
    return (
      <div className="flex min-h-[400px] w-full flex-col items-center justify-center gap-4 py-16 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]">
          <Icon name="alert-triangle" size={28} />
        </div>
        <Text as="h2" size="xl" weight="bold" tone="strong" family="display">
          No se ha podido cargar el inicio
        </Text>
        <Text as="p" size="xs" className="max-w-md text-[color:var(--color-label)]">
          Ha ocurrido un problema al recuperar los datos de tu cuadro de mando. Por favor, vuelve a
          intentarlo.
        </Text>
        {onRetry && (
          <Button
            variant="primary"
            size="sm"
            eventId="app.error.boundary"
            onClick={onRetry}
            className="mt-2"
          >
            Reintentar
          </Button>
        )}
      </div>
    );
  }

  // Cuántas tarjetas va a tener la banda inferior. La primera SIEMPRE está —o los objetivos
  // o su hueco explicativo—; las otras dos sólo si hay quedada y si hay reto. De ese número
  // depende la plantilla de la rejilla, y por eso se cuenta aquí y no se adivina en CSS.
  const tarjetasDeLaBanda = 1 + (dashboard.nextEvent ? 1 : 0) + (dashboard.community ? 1 : 0);

  return (
    <div
      className="flex w-full flex-col"
      data-page-id="PAGE-R005.C001-home-dashboard"
      data-figma-frame="19681:28040"
    >
      <Hero {...props} dashboard={dashboard} />
      {dashboard.siku && <SikuBar {...props} />}

      {/* LA TIRA DE DISPOSITIVOS VA ARRIBA, justo bajo el saludo, como en el nodo
			    19681:28040. Estaba AL FINAL DE LA PAGINA, detras de siete tarjetas: la fila
			    que dice si tus entrenos estan entrando solos era lo ultimo que se veia, y en
			    una pantalla con estados vacios ni se llegaba a ella.
			    Es una TIRA, no una tarjeta: cabe en una linea y no compite con los bloques
			    de contenido. Cuando no hay ninguno conectado si es una tarjeta, porque
			    entonces hay algo que explicar y algo que pulsar. */}
      {dashboard.devices.length > 0 ? (
        <DevicesStrip devices={dashboard.devices} syncLabel={dashboard.devicesSyncLabel} />
      ) : (
        <div className="mt-5">
          <TarjetaVacia
            titulo="Dispositivos"
            icono="plug"
            que="Tus entrenos, sin escribir nada"
            como="Conecta Garmin o Strava y cada actividad entra sola con su distancia, su tiempo y su frecuencia cardíaca."
            accion="Conectar"
            href={ROUTES.app.settings.integrations()}
          />
        </div>
      )}

      {dashboard.todaySchedule && dashboard.todaySchedule.length > 0 && (
        <div className="mt-5">
          <TodayScheduleCard {...props} />
        </div>
      )}

      {dashboard.stats.length > 0 &&
        dashboard.stats.some((s) => s.key === 'sessions_period' && !s.value.endsWith('/0')) && (
          <KpiStrip stats={dashboard.stats} />
        )}

      {/* Rejilla 898 + 24 + 446 (Figma), CON UN PELDAÑO INTERMEDIO.
          Saltaba de dos columnas a UNA en `xl` (1280 px), así que entre 1024 y 1280 —que
          es donde está la mayoría de los portátiles— la columna derecha pasaba a ancho
          completo y su contenido se estiraba: los siete días de «Tu semana» ocupaban 190 px
          cada uno. El carril derecho se fija en 340 px desde `lg` y sólo a partir de `xl`
          recupera la proporción del Figma. */}
      {/* LA COLUMNA DERECHA SE TOPA EN 446 px, que es lo que mide en el nodo.
          Estaba en proporción (`898fr / 446fr`), así que crecía sin límite con la ventana.
          Medido: a 1440 la tarjeta «Esta semana» salía de 457 px —bien—, pero a 1680 pasaba
          a 537, a 1920 a 616 y a 2560 a 829. Cada celda de la tira de días, que el nodo pone
          a 55 px, llegaba a 110: el doble. Eso es lo que se veía estirado y deformado.
          Con la derecha fija, el ancho que sobra se lo queda la izquierda, que es la que
          tiene contenido que se beneficia de él —el gráfico de carga, el feed—. */}
      <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_446px]">
        <div className="flex min-w-0 flex-col gap-5">
          {/* LA SESIÓN DE HOY VA PRIMERO, como en el nodo (`19681:28193`): su columna
              izquierda empieza por `card-Sesión de hoy`. «Primeros pasos» iba delante y la
              empujaba hacia abajo — y encima se pintaba siempre, incluso a quien ya tenía
              el reloj conectado. Ahora va detrás, y sólo mientras tenga algo que proponer. */}
          {dashboard.todaySession ? (
            <TodaySessionCard {...props} />
          ) : (
            <TarjetaVacia
              titulo="Sesión de hoy"
              icono="session"
              que="Hoy no tienes nada programado"
              como="Aquí aparece el entreno del día con su estructura y el botón para empezarlo. Programa uno en el calendario y lo verás."
              accion="Ir al calendario"
              href={ROUTES.app.season.programming()}
            />
          )}
          {/* «Primeros pasos» va DESPUÉS de la sesión de hoy y sólo mientras tenga algo
              que proponer: se marca con lo que el inicio ya sabe —dispositivos conectados y
              entrenador— y desaparece cuando no queda ninguno pendiente. */}
          <OnboardingCard isAthlete={props.isAthlete} dashboard={dashboard} />
          {dashboard.trainingLoad ? (
            <TrainingLoadCard load={dashboard.trainingLoad} />
          ) : (
            <TarjetaVacia
              titulo="Carga de entrenamiento"
              icono="trending"
              que="Tu forma y tu fatiga, dibujadas"
              como="Necesita entrenos registrados para calcularlas. Conecta tu reloj o Strava y entran solos, sin que escribas nada."
              accion="Conectar un dispositivo"
              href={ROUTES.app.settings.integrations()}
            />
          )}
          {dashboard.performance && <PerformanceCard performance={dashboard.performance} />}
          {dashboard.feed.length > 0 ? (
            <FeedCard posts={dashboard.feed} />
          ) : (
            <TarjetaVacia
              titulo="Feed de entrenamiento"
              icono="users"
              que="Los entrenos de la gente que sigues"
              como="Todavía no sigues a nadie. Busca a tus compañeros de club o a tu entrenador y sus sesiones aparecerán aquí."
              accion="Buscar gente"
              href={ROUTES.app.relationships()}
            />
          )}
          {dashboard.coachAthletes && (
            <CoachAthletesCard data={dashboard.coachAthletes} onAction={props.onAthleteAction} />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-5">
          {dashboard.week ? (
            <WeekCard week={dashboard.week} />
          ) : (
            <TarjetaVacia
              titulo="Esta semana"
              icono="calendar"
              que="Tu semana de un vistazo"
              como="Los siete días con su sesión, el volumen por día y cuánto llevas del plan. Programa tu semana y se rellena sola."
              accion="Planificar la semana"
              href={ROUTES.app.season.programming()}
            />
          )}
          {dashboard.season ? (
            <SeasonCard season={dashboard.season} />
          ) : props.temporadasActivables && props.temporadasActivables.length > 0 ? (
            // TIENES TEMPORADAS Y NINGUNA ESTA ACTIVA. Es un caso DISTINTO de «no tienes
            // ninguna», y hasta hoy los dos daban el mismo hueco con el mismo texto.
            <TemporadasSinActivar
              temporadas={props.temporadasActivables}
              activandoId={props.activandoTemporadaId ?? null}
              onActivar={props.onActivarTemporada}
            />
          ) : (
            <TarjetaVacia
              titulo="Temporada"
              // `seasons` es CalendarRange y a 20px se confunde con el `calendar` de
              // «Esta semana», que esta justo encima. La bandera dice mejor lo que es:
              // una temporada es la carrera hacia una meta.
              icono="flag"
              que="Aquí va tu temporada ACTIVA"
              // ESTE HUECO YA SOLO SALE CUANDO DE VERDAD NO HAY NINGUNA.
              //
              // Antes cubria DOS casos con el mismo texto —«no tienes ninguna» y «tienes
              // una en borrador»— porque «el DTO del home no trae cuantas hay» y el guard
              // B1 impide que el home consulte planning. Las dos cosas siguen siendo
              // ciertas y la conclusion era falsa: la capa de composicion
              // (`components/home/temporadas-del-home.ts`) es justo donde planning y home
              // se juntan, y de ahi baja la lista por prop. El caso «tengo una en
              // borrador» tiene ahora su propia tarjeta, con el boton que la activa.
              como="Aquí aparece la temporada que tengas ACTIVA, con sus fases y cuánto llevas. Crea la primera y se llena sola."
              accion="Ver mis temporadas"
              href={ROUTES.app.season.seasons()}
            />
          )}
          {dashboard.business && <BusinessCard business={dashboard.business} />}
          {/* SIEMPRE, no solo cuando ya hay hilos.
              Estaba condicionada a `messages.length > 0`, y el backend documenta ese campo
              como «siempre vacio» (`HomeDashboardEndpoints.cs`) mientras los hilos no lleguen
              por la capa de composicion. O sea: para quien no tuviera conversaciones —o
              contra el backend real— el inicio simplemente NO TENIA mensajes, que es
              exactamente lo que se ve. La tarjeta trae su compositor, sus filtros y ahora su
              estado vacio, asi que vacia tambien sirve: deja empezar una. */}
          <MessagesCard messages={dashboard.messages} onSend={props.onSendMessage} />
        </div>
      </div>

      {/* BANDA INFERIOR — SIN HUECOS.
			    Iba con tres columnas FIJAS (`437fr_437fr_446fr`) y las dos ultimas tarjetas
			    —proxima quedada y comunidad— solo existen si el DTO las manda, que hoy no
			    lo hace nunca (`dashboard.mapper.ts`: `nextEvent: null`, `community: null`).
			    Resultado medido en pantalla: una tarjeta de «Objetivos» ocupando un tercio y
			    DOS TERCIOS DE HUECO a su derecha, al final de la pagina. Eso es lo que no
			    cuadraba.
			    Con `auto-fit` + `minmax`, la fila se reparte entre las tarjetas que hay: una
			    sola ocupa el ancho, dos se reparten a mitades, tres vuelven a los tercios del
			    Figma. La rejilla se adapta al contenido en vez de reservarle sitio a lo que
			    no ha llegado. */}
      <section
        className={cn(
          'mt-5 grid gap-6',
          // CON LAS TRES, LA PLANTILLA DEL NODO. `19681:28759` no las reparte en tercios
          // iguales: 437 + 24 + 437 = 898, que es EXACTAMENTE el ancho de la columna
          // izquierda de arriba, y la tercera mide 446, que es el de la derecha. O sea, la
          // banda continúa las dos columnas de la rejilla en vez de cortar la página con
          // una retícula distinta. En tercios iguales (452/452/452, medido) esa alineación
          // se pierde y se nota.
          //
          // La tercera va en PÍXELES, no en `fr`, por lo mismo que la columna derecha del
          // inicio: un `fr` es un ancho sin techo.
          tarjetasDeLaBanda === 3
            ? 'grid-cols-1 lg:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_446px]'
            : // CON MENOS, `auto-fit`. Las dos últimas dependen de que haya quedada y reto:
              // reservarles sitio cuando no existen dejaba dos tercios de hueco al final de
              // la página, que es como estaba antes y no cuadraba.
              'grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))]',
        )}
      >
        {dashboard.objectives.length > 0 ? (
          <ObjectivesCard
            objectives={dashboard.objectives}
            globalPct={dashboard.objectivesGlobalPct}
          />
        ) : (
          <TarjetaVacia
            titulo="Objetivos"
            icono="trophy"
            que="Lo que te has propuesto este mes"
            como="Ponte una meta de volumen o de constancia y aquí verás cuánto llevas de ella."
            accion="Añadir un objetivo"
            href={ROUTES.app.season.performance()}
          />
        )}
        {dashboard.nextEvent && <NextEventCard event={dashboard.nextEvent} />}
        {dashboard.community && <CommunityCard community={dashboard.community} />}
      </section>
    </div>
  );
}

// ─── Piezas compartidas ───────────────────────────────────────────────────

/** Tarjeta base: blanca, radio 16, borde divisor, padding 18. */
/**
 * Tarjeta de un widget que todavia no tiene datos.
 *
 * Usa el MISMO `Card` y la MISMA `CardHeader` que la version llena, asi que cuando llega
 * el primer dato la tarjeta no salta de sitio ni cambia de ancho: solo se le cae el
 * interior. Sin esto, el home se reorganizaria entero en cuanto el usuario registra su
 * primera sesion.
 */
