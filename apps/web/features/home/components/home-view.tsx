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

import { Icon, type IconName } from '@/components/ui/icon';
import { HOME_DICTIONARIES } from '@/lib/i18n/dictionaries/home';
import { Link } from '@/lib/i18n/link';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import { sportColor, sportGlyphForCode } from '@/shared/sports-catalog/sport-presentation';
import {
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog/use-sports-catalog';
import { Button, Text, KpiStrip as UiKpiStrip, WidgetVacio } from '@/shared/ui';
import { SportGlyph, type SportGlyphName } from '@/shared/ui/primitives/sport-glyph';
import { hace } from '@/shared/utils/hace';
import { type ReactNode, useState } from 'react';
import type {
  HomeAthleteAlert,
  HomeBusiness,
  HomeCoachAthletes,
  HomeCommunity,
  HomeDevice,
  HomeFeedPost,
  HomeMessage,
  HomeNextEvent,
  HomeObjective,
  HomePerformance,
  HomeSeason,
  HomeStat,
  HomeTrainingLoad,
  HomeViewProps,
  HomeWeek,
} from './home-view-props';

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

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
      <div className="mt-5 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,898fr)_446fr]">
        <div className="flex min-w-0 flex-col gap-5">
          <OnboardingCard isAthlete={props.isAthlete} />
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
          ) : (
            <TarjetaVacia
              titulo="Temporada"
              // `seasons` es CalendarRange y a 20px se confunde con el `calendar` de
              // «Esta semana», que esta justo encima. La bandera dice mejor lo que es:
              // una temporada es la carrera hacia una meta.
              icono="flag"
              que="Aquí va tu temporada ACTIVA"
              // POR QUE ESTE TEXTO Y NO «CREA LA TUYA».
              //
              // Este hueco NO significa «no tienes temporadas». El home solo pinta la
              // temporada en estado `activa` —el backend filtra por esa cadena exacta,
              // `GetTrainingOverview.cs:34,160`— y una temporada recien creada NACE EN
              // `borrador` (`TrainingEfModels.cs:44`; el dominio admite `activa`,
              // `borrador`, `completada` y `archivada`).
              //
              // O sea: se pueden tener tres temporadas hechas y ver este hueco igual.
              // Decir ahi «crea la tuya» manda a crear una CUARTA, que es lo contrario
              // de lo que hace falta. El DTO del home no trae cuantas hay —solo
              // `activeSeason`— y el guard B1 impide que el home consulte planning, asi
              // que el texto cubre LOS DOS casos y el boton lleva donde se resuelven.
              como="Solo se muestra la temporada que esté ACTIVA. Si ya has creado alguna y no la ves aquí, es que sigue en borrador: ábrela y actívala."
              accion="Ver mis temporadas"
              href={ROUTES.app.season.seasons()}
            />
          )}
          {dashboard.business && <BusinessCard business={dashboard.business} />}
          {dashboard.messages.length > 0 && (
            <MessagesCard messages={dashboard.messages} onSend={props.onSendMessage} />
          )}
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
      <section className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,320px),1fr))] gap-6">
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
function TarjetaVacia({
  titulo,
  icono,
  que,
  como,
  accion,
  href,
}: {
  titulo: string;
  icono: IconName;
  /** Que ES esta seccion. */
  que: string;
  /** Que tiene que hacer el usuario para que se llene. */
  como: string;
  accion?: string;
  href?: string;
}) {
  return (
    <Card>
      <CardHeader title={titulo} />
      <WidgetVacio icono={icono} titulo={que} instruccion={como} accion={accion} href={href} />
    </Card>
  );
}

function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        'rounded-[var(--radius-xl)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-[18px]',
        className,
      )}
    >
      {children}
    </section>
  );
}

/**
 * Cabecera de tarjeta: título a la izquierda, filete que rellena el hueco y CTA a la
 * derecha. El filete es del Figma y es lo que hace que todas las cabeceras se lean
 * como una sola familia.
 */
function CardHeader({
  title,
  badge,
  action,
  href,
  onClick,
  eventId,
}: {
  title: string;
  badge?: ReactNode;
  action?: string;
  href?: string;
  onClick?: () => void;
  eventId?: string;
}) {
  const cta = action ? (
    <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-[color:var(--color-label)] transition-colors group-hover/cta:text-[color:var(--color-text-strong)]">
      {action}
      <Icon name="chevron" size={11} />
    </span>
  ) : null;

  return (
    <header className="mb-4 flex items-center gap-3">
      <Text as="h2" size="base" weight="bold" tone="strong" family="display" className="shrink-0">
        {title}
      </Text>
      {badge}
      <span
        className="h-px min-w-4 flex-1 bg-[color:var(--color-card-border)]"
        aria-hidden="true"
      />
      {action &&
        (href ? (
          <Link href={href} data-event-id={eventId} className="group/cta">
            {cta}
          </Link>
        ) : (
          <Button
            variant="link"
            size="sm"
            eventId="home.widget.action"
            onClick={onClick}
            className="group/cta h-auto p-0 normal-case tracking-normal no-underline"
          >
            {cta}
          </Button>
        ))}
    </header>
  );
}

/** Micro-etiqueta gris de 10px en versalitas, la que rotula cada dato del Figma. */
function Micro({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'text-2xs font-medium uppercase tracking-[0.6px] text-[color:var(--color-label)]',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Píldora suave reutilizable (estado, contador, etiqueta). */
function Pill({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'lime' | 'danger' | 'success';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]',
    lime: 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]',
    danger: 'bg-[color:var(--color-danger-soft)] text-[color:var(--color-danger)]',
    success: 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]',
  } as const;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-bold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Barra de progreso de 4px. La lima aquí SÍ: es avance hacia un objetivo. */
function Bar({ pct, className }: { pct: number; className?: string }) {
  return (
    <span
      className={cn(
        'block h-1 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]',
        className,
      )}
    >
      <span
        className="block h-full rounded-full bg-[color:var(--color-primary)]"
        style={{ width: `${Math.min(100, Math.max(0, pct))}%` }}
      />
    </span>
  );
}

function Avatar({
  initials,
  color,
  size = 34,
  className,
}: {
  initials: string;
  color?: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: color ?? 'var(--color-text-strong)',
      }}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-bold text-[color:var(--color-surface)]',
        className,
      )}
    >
      {initials}
    </span>
  );
}

/** CTA lima (acción principal) y CTA de contorno (secundaria). */
const CTA =
  'inline-flex h-[35px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-bold transition-opacity';
const CTA_PRIMARY = `${CTA} bg-[color:var(--color-primary)] text-[var(--color-on-primary)] hover:opacity-90`;
const CTA_GHOST = `${CTA} border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]`;

// ─── Hero + SIKU ──────────────────────────────────────────────────────────

// «NUEVA SESIÓN» VUELVE, y «Personalizar» no. No es el mismo caso.
//
// Aquí ponía que los dos sobraban porque «"Nueva sesión" ya está en la tarjeta de la sesión
// de hoy». Medido: esa tarjeta ofrece «Iniciar sesión» y «Ver detalles», que son otra cosa
// —arrancar la sesión que YA tienes, no crear una—, y además sólo se pinta si hay sesión
// hoy. Un día en blanco, que es justo cuando querrías crear una, no había ni tarjeta ni
// botón. Y `onNewSession` llevaba desde entonces siendo una prop obligatoria que el
// container rellenaba y que la vista NO invocaba en ningún sitio: un gesto muerto.
//
// «Personalizar» sí se queda fuera, y por su propia razón: no existe. Barrido en el
// repositorio, cero resultados fuera del banner de cookies y del alta. Un botón que no
// hace nada es peor que no tenerlo.
function Hero({ dashboard, onNewSession }: HomeViewProps) {
  const t = useDict(HOME_DICTIONARIES);
  if (!dashboard) return null;
  return (
    <header className="flex flex-wrap items-center gap-4">
      <Avatar initials={dashboard.initials} size={46} className="text-base" />
      <div className="flex min-w-0 flex-col">
        <Text
          as="h1"
          size="2xl"
          weight="bold"
          tone="strong"
          family="display"
          className="leading-tight tracking-[-0.4px]"
        >
          {dashboard.greeting.title}
        </Text>
        <Text as="p" size="xs" className="text-[color:var(--color-label)]">
          {dashboard.greeting.dateLabel}
        </Text>
      </div>

      {/* El filete que empuja el botón al canto, como en el nodo 19681:28079. `ml-auto`
          en el botón bastaría, pero entonces a 360 px el botón se pega al saludo sin
          nada que los separe; el filete se encoge a cero y sigue habiendo aire. */}
      <span
        className="ml-auto hidden h-px min-w-4 flex-1 bg-[color:var(--color-card-border)] sm:block"
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={onNewSession}
        data-event-id="home.session.new"
        className={`${CTA_PRIMARY} ml-auto sm:ml-0`}
      >
        {t.action_new_session}
      </button>
    </header>
  );
}

/**
 * El siku-service devuelve a veces una frase entera como `ctaWhy` en vez de una
 * etiqueta ("Tu Readiness está en -13, zona de fatiga moderada — …"). Metida en un botón
 * revienta la barra, así que por encima de este largo el botón usa la etiqueta corta
 * del diseño y la frase baja al detalle desplegable, donde sí se lee.
 */
const LONG_CTA = 22;

function SikuBar({ dashboard, onSikuApply }: HomeViewProps) {
  const t = useDict(HOME_DICTIONARIES);
  const [open, setOpen] = useState(false);
  const siku = dashboard?.siku;
  if (!siku) return null;

  const whyIsSentence = siku.ctaWhy.length > LONG_CTA;
  const applyIsSentence = (siku.ctaApply ?? '').length > LONG_CTA;

  return (
    <section className="mt-4 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] px-4 py-3.5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex size-[26px] shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]">
          <Icon name="sparkles" size={14} />
        </span>
        {/* `basis-64` y NO `min-w-0`: con base 0 el texto se encogía hasta una palabra por
            línea antes de que los botones se dieran por vencidos —a 390 px la frase salía
            en columna—. Con una base de 16rem, cuando no cabe junto a los botones, es la
            fila la que se parte. */}
        <Text as="p" size="sm" className="flex-1 basis-64 text-[color:var(--color-text)]">
          {siku.message}
        </Text>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            data-event-id="home.siku.why"
            title={whyIsSentence ? siku.ctaWhy : undefined}
            className={CTA_GHOST}
          >
            {whyIsSentence ? t.siku_why_short : siku.ctaWhy}
          </button>
          {siku.ctaApply && (
            <button
              type="button"
              onClick={onSikuApply}
              data-event-id="home.siku.apply"
              title={applyIsSentence ? siku.ctaApply : undefined}
              className={cn(CTA_PRIMARY, 'max-w-[13rem]')}
            >
              <span className="truncate">{siku.ctaApply}</span>
            </button>
          )}
        </div>
      </div>
      {open && (whyIsSentence || siku.basis) && (
        <div className="mt-3 flex flex-col gap-1 border-t border-[color:var(--color-card-border)] pt-3">
          {whyIsSentence && (
            <p className="text-xs text-[color:var(--color-text-muted)]">{siku.ctaWhy}</p>
          )}
          {siku.basis && (
            <p className="text-2xs text-[color:var(--color-label)]">
              {t.siku_basis_prefix} {siku.basis}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

// ─── KPI · banda de una sola fila ─────────────────────────────────────────
//
// LO QUE SUSTITUYE, Y POR QUÉ NO ERA CUESTIÓN DE ENCOGER
//
// Eran cinco TARJETAS de 140 px: cinco bordes, cinco fondos y cinco sombras para cinco
// cifras. Encogerlas ayudaba pero no arreglaba el problema de fondo — un KPI no es una
// tarjeta. En esta página las tarjetas son objetos con los que se hace algo (se abren, se
// pulsan, tienen su CTA); un KPI es un número de vistazo. Dándole la misma caja se le daba
// el mismo peso visual que a la sesión de hoy o al plan de la semana, y encima cinco veces
// seguidas. Por eso «se veía mal»: no era el tamaño, era la jerarquía.
//
// Ahora es UNA banda con los cinco datos en LA MISMA FILA, separados por un filete de 1px.
// Cero recuadros, un solo bloque, y la vista pasa de leer cinco objetos a leer una línea.
//
// LAS TRES DECISIONES
//
//  1. **Siempre una fila.** En pantalla estrecha NO se apila —apilar era lo que la volvía
//     interminable en el móvil—: la banda se DESLIZA en horizontal. Cada columna tiene un
//     ancho mínimo para que su rótulo nunca se parta, y el desbordamiento se desplaza.
//  2. **Fuera los iconos.** En una rejilla de tarjetas orientaban; en una fila densa de
//     rótulos en versalitas son ruido, y su columna se llevaba 20 px de ancho que ahora usa
//     el texto.
//  3. **El progreso sigue, en 2 px.** El pie ya dice el porcentaje, pero la proporción se
//     lee antes en una barra que en una cifra, y en horizontal cuesta 2 px UNA vez, no por
//     tarjeta.
//
// Los cinco datos siguen todos: valor, unidad, tendencia, progreso y pie.

/**
 * LA BANDA DE INDICADORES. La forma —una sola caja, filetes de 1 px, fila que se desliza—
 * vive en `shared/ui/patterns/kpi-strip.tsx` con el porqué de cada decisión. Aquí sólo se
 * traduce el contrato de Inicio a esa forma.
 *
 * Estaba escrita aquí y otra vez, palabra por palabra, en Rendimiento. Y ya habían empezado
 * a separarse: Inicio pintaba de VERDE lo que sube y Rendimiento en gris. Gana el gris —con
 * cinco celdas seguidas, cinco flechas verdes son una guirnalda y el color deja de señalar—,
 * y sobre todo gana que ahora sólo se pueda cambiar en un sitio.
 */
function KpiStrip({ stats }: { stats: HomeStat[] }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <UiKpiStrip
      className="mt-4"
      ariaLabel={t.stats_label}
      items={stats.map((stat) => ({
        key: stat.key,
        label: stat.label,
        value: stat.value,
        unit: stat.unit,
        delta: stat.delta ?? undefined,
        deltaTone: stat.deltaTone === 'neutral' ? 'flat' : stat.deltaTone,
        hint: stat.caption,
        progressPct: stat.progressPct,
      }))}
    />
  );
}

// ─── Agenda del día ───────────────────────────────────────────────────────

// ─── Onboarding Checklist ──────────────────────────────────────────────────

function OnboardingCard({ isAthlete }: { isAthlete?: boolean }) {
  const [expandedStep, setExpandedStep] = useState<number>(0);
  const [completedSteps, setCompletedSteps] = useState<Set<number>>(new Set());

  const toggleStep = (index: number) => {
    setExpandedStep((prev) => (prev === index ? -1 : index));
  };

  const steps = isAthlete
    ? [
        {
          title: 'Configura tu perfil de deportista',
          description: 'Añade una foto, tus marcas y una biografía para que te conozcan mejor.',
          actionLabel: 'Completar perfil',
          href: ROUTES.app.settings.profile(),
        },
        {
          title: 'Conecta tus dispositivos',
          description:
            'Sincroniza tus cuentas de Garmin, Strava o Wahoo para importar entrenamientos automáticamente.',
          actionLabel: 'Conectar aplicaciones',
          href: ROUTES.app.settings.integrations(),
        },
        {
          title: 'Encuentra a tu entrenador',
          description:
            'Únete a un equipo o busca un entrenador para empezar a recibir tu planificación.',
          actionLabel: 'Buscar entrenador',
          href: ROUTES.app.relationships(),
        },
        {
          title: 'Explora SIKU, tu asistente IA',
          description:
            'Interactúa con SIKU en el calendario. Pídele que analice datos, ajuste planificaciones o sugiera entrenamientos.',
          actionLabel: 'Abrir calendario',
          href: ROUTES.app.season.programming(),
        },
      ]
    : [
        {
          title: 'Configura tu perfil de entrenador',
          description:
            'Añade una foto, tu especialidad y una biografía para que tus deportistas te conozcan mejor.',
          actionLabel: 'Completar perfil',
          href: ROUTES.app.settings.profile(),
        },
        {
          title: 'Invita a tus primeros deportistas',
          description:
            'Gestiona los entrenamientos de tus deportistas invitándolos a unirse a tu equipo en TrainingView.',
          actionLabel: 'Invitar deportistas',
          href: ROUTES.app.athletes(),
        },
        {
          title: 'Conecta tus dispositivos',
          description:
            'Sincroniza tus cuentas de Garmin, Strava o Wahoo para importar entrenamientos automáticamente.',
          actionLabel: 'Conectar aplicaciones',
          href: ROUTES.app.settings.integrations(),
        },
        {
          title: 'Crea tu primera plantilla',
          description:
            'Ahorra tiempo guardando tus entrenamientos más frecuentes en la biblioteca de sesiones.',
          actionLabel: 'Ir a biblioteca',
          href: ROUTES.app.season.library(),
        },
        {
          title: 'Explora SIKU, tu asistente IA',
          description:
            'Interactúa con SIKU en el calendario. Pídele que analice datos, ajuste planificaciones o sugiera entrenamientos.',
          actionLabel: 'Abrir calendario',
          href: ROUTES.app.season.programming(),
        },
      ];

  return (
    <Card className="flex flex-col gap-4">
      <div className="flex items-center justify-between mb-2">
        <Text as="h2" size="base" weight="bold" tone="strong" family="display">
          Primeros pasos
        </Text>
        <div className="flex items-center gap-2 bg-[color:var(--color-surface-muted)] px-3 py-1 rounded-full border border-[color:var(--color-border)] shadow-sm">
          <span className="h-2 w-2 rounded-full bg-[color:var(--color-primary)] animate-pulse" />
          <Text as="span" size="xs" weight="medium" tone="strong">
            {completedSteps.size}/{steps.length} completados
          </Text>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        {steps.map((step, idx) => {
          const isExpanded = expandedStep === idx;
          const isCompleted = completedSteps.has(idx);

          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: array is static
            <div
              key={idx}
              className={cn(
                'flex flex-col rounded-xl transition-all duration-200 overflow-hidden border',
                isExpanded
                  ? 'bg-[color:var(--color-surface)] border-[color:var(--color-border)] shadow-sm'
                  : 'bg-[color:var(--color-surface-muted)] border-transparent hover:bg-[color:var(--color-surface-inset)]',
              )}
            >
              <button
                type="button"
                onClick={() => toggleStep(idx)}
                className="flex items-center gap-3 w-full p-3.5 text-left focus:outline-none"
              >
                <Icon
                  name="chevron"
                  size={14}
                  className={cn(
                    'shrink-0 text-[color:var(--color-label)] transition-transform duration-200',
                    isExpanded ? 'rotate-90' : '',
                  )}
                />

                <div
                  className={cn(
                    'flex shrink-0 items-center justify-center size-5 rounded-full border transition-colors',
                    isCompleted
                      ? 'bg-[color:var(--color-primary)] border-[color:var(--color-primary)] text-[color:var(--color-on-primary)]'
                      : 'border-[color:var(--color-border-strong)] bg-[color:var(--color-surface)]',
                  )}
                  onClick={(e) => {
                    e.stopPropagation();
                    const next = new Set(completedSteps);
                    if (next.has(idx)) next.delete(idx);
                    else next.add(idx);
                    setCompletedSteps(next);
                  }}
                >
                  {isCompleted && <Icon name="check" size={12} />}
                </div>

                <Text
                  as="span"
                  size="sm"
                  weight={isExpanded ? 'bold' : 'medium'}
                  tone="strong"
                  className={cn(
                    'flex-1 transition-all',
                    isCompleted && 'line-through text-[color:var(--color-label)]',
                  )}
                >
                  {step.title}
                </Text>
              </button>

              {isExpanded && (
                <div className="flex flex-col gap-4 px-3.5 pb-4 pl-[48px] animate-in slide-in-from-top-2 fade-in duration-200">
                  <Text
                    as="p"
                    size="sm"
                    className="text-[color:var(--color-label)] leading-relaxed"
                  >
                    {step.description}
                  </Text>
                  <Link
                    href={step.href}
                    className="self-start px-4 py-2 bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] rounded-[var(--radius-lg)] text-xs font-bold transition-transform hover:scale-[1.02] active:scale-95 shadow-md shadow-[color:var(--color-primary)]/20"
                  >
                    {step.actionLabel}
                  </Link>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function TodayScheduleCard({ dashboard }: HomeViewProps) {
  const { data: sports } = useSportsQuery();
  const { data: disciplines } = useSportDisciplinesQuery();
  const sessions = dashboard?.todaySchedule;
  if (!sessions || sessions.length === 0) return null;

  const referenceDate = dashboard?.referenceDate ? new Date(dashboard.referenceDate) : new Date();
  const monthStr = referenceDate
    .toLocaleDateString('es-ES', { month: 'short' })
    .replace(/^\w/, (c) => c.toUpperCase());
  const dayStr = referenceDate.getDate().toString();
  const weekdayStr = referenceDate
    .toLocaleDateString('es-ES', { weekday: 'long' })
    .replace(/^\w/, (c) => c.toUpperCase());

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-col sm:flex-row sm:min-h-[120px]">
        {/* Lado izquierdo: Fecha */}
        <div className="flex w-full sm:w-[130px] shrink-0 flex-col justify-between bg-[color:var(--color-primary-soft)] p-5">
          <Text
            as="div"
            size="2xl"
            weight="bold"
            className="leading-tight text-[color:var(--color-text-strong)]"
          >
            {monthStr} {dayStr}
          </Text>
          <Text
            as="div"
            size="xs"
            className="mt-4 font-medium text-[color:var(--color-text-strong)] opacity-80"
          >
            {weekdayStr}
          </Text>
        </div>
        {/* Lado derecho: Sesiones */}
        <div className="flex flex-1 flex-col justify-center gap-3 p-5 bg-[color:var(--color-surface)]">
          {sessions.map((s, idx) => {
            const discipline = disciplines?.find((d) => d.id === s.sport || d.code === s.sport);
            const realSport = sports?.find(
              (sp) => sp.id === discipline?.sportId || sp.code === s.sport || sp.id === s.sport,
            );
            const bgColor = realSport ? sportColor(realSport) : s.color || 'var(--color-primary)';
            return (
              <div
                key={s.id || idx}
                className="relative flex flex-col justify-center overflow-hidden rounded-[var(--radius-lg)] px-4 py-3 shadow-[0_1px_3px_rgba(0,0,0,0.05)] ring-1 ring-[color:var(--color-card-border)]"
                style={{
                  backgroundColor: `color-mix(in oklch, ${bgColor} 14%, transparent)`,
                }}
              >
                <div
                  className="absolute bottom-0 left-0 top-0 w-1.5"
                  style={{ backgroundColor: bgColor }}
                />
                <Text as="div" size="sm" weight="semibold" tone="strong" className="truncate">
                  {s.title}
                </Text>
                <Text as="div" size="xs" className="mt-1 text-[color:var(--color-label)]">
                  {s.timeLabel}
                </Text>
              </div>
            );
          })}
        </div>
      </div>
    </Card>
  );
}

// ─── Sesión de hoy (898×248) ──────────────────────────────────────────────

function TodaySessionCard({ dashboard, onStartSession }: HomeViewProps) {
  const t = useDict(HOME_DICTIONARIES);
  const { data: sports } = useSportsQuery();
  const { data: disciplines } = useSportDisciplinesQuery();
  const s = dashboard?.todaySession;
  if (!s) return null;

  const discipline = disciplines?.find((d) => d.id === s.sport || d.code === s.sport);
  const realSport = sports?.find(
    (sp) => sp.id === discipline?.sportId || sp.code === s.sport || sp.id === s.sport,
  );
  const color = realSport ? sportColor(realSport) : s.sportColor;
  // SIN NOMBRE NO HAY CHIP.
  //
  // Aquí caía a `s.sport` —el GUID crudo— cuando la disciplina no estaba en el catálogo:
  // un identificador de 36 caracteres pintado como si fuera el nombre de un deporte. Y con
  // `sport: null` sería un chip vacío de color. Se pinta cuando hay algo que decir.
  const displayName = discipline?.name ?? realSport?.name ?? null;

  return (
    <Card className="p-5">
      <CardHeader
        title={t.today_title}
        action={t.action_view_plan}
        href={ROUTES.app.season.programming()}
        eventId="home.widget.action"
      />
      <div className="flex flex-col gap-5 lg:flex-row">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-3">
            {displayName ? (
              <span
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-bold"
                style={{
                  background: `color-mix(in oklch, ${color} 14%, transparent)`,
                  color: color,
                }}
              >
                {displayName}
              </span>
            ) : null}
            <Micro>{s.timeLabel}</Micro>
          </div>

          <Text
            as="h3"
            size="xl"
            weight="bold"
            tone="strong"
            family="display"
            className="mt-2.5 tracking-[-0.2px]"
          >
            {s.title}
          </Text>
          <Text as="p" size="xs" className="mt-1 text-[color:var(--color-label)]">
            {s.planLabel}
          </Text>

          {/* Rejilla, no `flex-wrap`.
              Con flex el separador se ponía a «todos menos el primero», así que al saltar
              de línea el primero de la segunda fila heredaba filete y sangría y quedaba
              descolgado —es lo que le pasaba a «Z1–Z3» a 390 px—. En una rejilla las
              columnas son fijas y el filete se cancela por posición: `4n+1` en ancho y
              `2n+1` en estrecho son SIEMPRE el primero de su fila. */}
          <div
            className={cn(
              // `w-fit`: las columnas miden lo que mide su contenido y la fila se queda a
              // la izquierda. Sin él la rejilla reparte TODO el ancho y a 820 px cuatro
              // cifras cortas quedaban separadas por 150 px de nada, que es la misma
              // enfermedad que estiraba los días de la semana.
              'mt-4 grid w-fit grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 sm:gap-x-8',
              '[&>*:nth-child(2n+1)]:border-l-0 [&>*:nth-child(2n+1)]:pl-0',
              'sm:[&>*:nth-child(2n+1)]:border-l sm:[&>*:nth-child(2n+1)]:pl-8',
              'sm:[&>*:nth-child(4n+1)]:border-l-0 sm:[&>*:nth-child(4n+1)]:pl-0',
            )}
          >
            {s.metrics.map((m, i) => (
              <div
                key={m.label}
                className={cn(
                  'flex min-w-0 flex-col gap-0.5',
                  i > 0 && 'border-l border-[color:var(--color-card-border)] pl-8',
                )}
              >
                <Text as="span" size="lg" weight="bold" tone="strong" family="display">
                  {m.value}
                </Text>
                <span className="text-2xs text-[color:var(--color-label)]">{m.label}</span>
              </div>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onStartSession}
              data-event-id="home.session.start"
              className={CTA_PRIMARY}
            >
              <Icon name="play" size={13} />
              {t.action_start}
            </button>
            <Link
              href={ROUTES.app.season.sessions()}
              data-event-id="home.session.details"
              className={CTA_GHOST}
            >
              {t.action_details}
            </Link>
          </div>
        </div>

        {/* Panel ESTRUCTURA — 242 de ancho en el Figma */}
        <aside className="flex w-full shrink-0 flex-col gap-2 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] p-4 lg:w-[242px]">
          <Micro>{t.structure_title}</Micro>
          {/* LAS BARRAS SE REPARTEN EL ANCHO, sean las que sean.
              El nodo 19681:28240 dibuja OCHO barras de 20 px llenando 212, pero el DTO no
              manda ocho repeticiones: manda el reparto por ZONA, que son cinco como mucho.
              Con `justify-center` y 11 px fijos, cinco barras ocupaban 79 px de 212 y la
              caja quedaba con un tercio de dibujo y dos tercios de aire.
              `flex-1` con techo de 20 px —el ancho del Figma— y `justify-between` reparte:
              el gráfico llena la caja con cinco zonas igual que lo haría con ocho. */}
          <div className="flex h-[74px] items-end justify-between gap-1.5" aria-hidden="true">
            {s.structure.map((v, i) => {
              const max = Math.max(...s.structure, 1);
              const peak = v >= max;
              return (
                <span
                  key={String(i)}
                  className={cn(
                    'min-w-[6px] max-w-[20px] flex-1 rounded-[var(--radius-sm)]',
                    peak
                      ? 'bg-[color:var(--color-primary)]'
                      : 'bg-[color:var(--color-text-strong)]',
                  )}
                  style={{ height: `${Math.max(10, (v / max) * 100)}%` }}
                />
              );
            })}
          </div>
          <Text as="span" size="xs" weight="semibold" tone="strong">
            {s.structureLabel}
          </Text>
          {s.structureSublabel && (
            <span className="text-2xs leading-snug text-[color:var(--color-label)]">
              {s.structureSublabel}
            </span>
          )}
        </aside>
      </div>
    </Card>
  );
}

// ─── Carga de entrenamiento (898×280) ─────────────────────────────────────

/**
 * «Neuromuscular · −11,2» — el rótulo de la curva con su último punto.
 *
 * Sin serie no se añade nada: una curva vacía con un «0» detrás diría que la medición
 * existe y vale cero, que es lo contrario de que no haya medición.
 */
function etiquetaDeCurva(rotulo: string, serie: readonly number[]): string {
  const ultimo = serie.at(-1);
  if (ultimo === undefined) return rotulo;
  return `${rotulo} · ${ultimo.toLocaleString('es-ES', { maximumFractionDigits: 1 })}`;
}

function TrainingLoadCard({ load }: { load: HomeTrainingLoad }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="p-5">
      <CardHeader
        title={t.load_title}
        action={load.rangeLabel}
        href={ROUTES.app.season.performance()}
        eventId="home.widget.action"
      />
      {/* LA LEYENDA DICE EL ÚLTIMO VALOR DE CADA CURVA.
          Las cuatro cifras que el nodo pone bajo el gráfico son las del PMC y no se pueden
          calcular hoy (ver el contrato). Sin ellas, la tarjeta era un dibujo sin un solo
          número: el último punto de cada serie es el dato que se busca al mirar un gráfico
          así, y ya está en las series que llegan. Si una serie viene vacía, su punto no se
          escribe — no se pinta un cero. */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <LegendDot
          color="var(--color-lime-500)"
          label={etiquetaDeCurva(t.load_neuromuscular, load.neuromuscular)}
        />
        <LegendDot
          color="var(--color-amber-600)"
          label={etiquetaDeCurva(t.load_cardiovascular, load.cardiovascular)}
        />
        <LegendDot
          color="var(--color-blue-500)"
          label={etiquetaDeCurva(t.load_metabolic, load.metabolic)}
        />
      </div>
      <div className="mt-3 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] px-4 py-3">
        <TridimensionalLoadChart
          neuromuscular={load.neuromuscular}
          cardiovascular={load.cardiovascular}
          metabolic={load.metabolic}
        />
      </div>
      {/* Y LA FILA DE CIFRAS SÓLO SI HAY ALGUNA. Antes se pintaba siempre, y el mapper
          rellenaba con `"0"` lo que no venía: cuatro ceros presentados como una medición
          de la forma y la fatiga de alguien. */}
      {(load.forma || load.fatiga || load.estado || load.ratio) && (
        <div
          className={cn(
            'mt-4 grid grid-cols-2 gap-4 border-t border-[color:var(--color-card-border)] pt-4',
            load.ratio ? 'sm:grid-cols-4' : 'sm:grid-cols-3',
          )}
        >
          {load.forma && <LoadStat value={load.forma} label={t.load_forma} />}
          {load.fatiga && <LoadStat value={load.fatiga} label={t.load_fatiga} />}
          {load.estado && (
            <LoadStat value={load.estado} label={t.load_estado} tag={load.estadoTag} />
          )}
          {load.ratio && <LoadStat value={load.ratio} label={t.load_ratio} tag={load.ratioTag} />}
        </div>
      )}
    </Card>
  );
}

function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-2xs text-[color:var(--color-text-muted)]">
      <span className="size-2 rounded-full" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

function LoadStat({ value, label, tag }: { value: string; label: string; tag?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-center gap-2">
        <Text as="span" size="xl" weight="bold" tone="strong" family="display">
          {value}
        </Text>
        {tag && <Pill tone="lime">{tag}</Pill>}
      </span>
      <span className="text-2xs text-[color:var(--color-label)]">{label}</span>
    </div>
  );
}

// ─── Tu rendimiento (898×192) ─────────────────────────────────────────────

function PerformanceCard({ performance: p }: { performance: HomePerformance }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="p-5">
      <CardHeader
        title={t.performance_title}
        action={t.action_view_performance}
        href={ROUTES.app.season.performance()}
        eventId="home.widget.action"
      />

      {/* UN BLOQUE SIN DATO NO SE PINTA.
          El Figma dibuja «Umbral actual», «Último test» y «Próximo test», y para los tres
          no hay dato en ninguna parte —barrido sobre `api-spec/app-api.json`: cero
          resultados para `threshold`, `css`, `ftp`, `lastTest` y `nextTest`—. Pintarlos
          vacíos, o con un guion, es prometer una medición que nadie hace. */}
      <div className="flex flex-wrap gap-x-10 gap-y-5">
        {p.thresholdLabel && p.thresholdValue ? (
          <PerfBlock
            label={p.thresholdLabel}
            value={p.thresholdValue}
            detail={p.thresholdDelta ?? ''}
            highlight
          />
        ) : null}
        {p.lastTestLabel && p.lastTestValue ? (
          <PerfBlock
            label={p.lastTestLabel}
            value={p.lastTestValue}
            detail={p.lastTestDetail ?? ''}
          />
        ) : null}
        {p.nextTestLabel && p.nextTestValue ? (
          <PerfBlock
            label={p.nextTestLabel}
            value={p.nextTestValue}
            detail={p.nextTestDetail ?? ''}
          />
        ) : null}
        <div className="flex flex-col gap-2">
          <Micro>{p.marksLabel}</Micro>
          <div className="flex flex-wrap gap-2">
            {p.marks.map((m) => (
              <Pill key={m} className="font-semibold">
                {m}
              </Pill>
            ))}
          </div>
        </div>
      </div>

      {/* `flex-wrap` + `min-w-4` en el filete: los dos rótulos van `shrink-0`, así que a
          390 px sumaban más que el ancho y desbordaban 8 px. Ahora la nota baja de línea
          en vez de empujar. */}
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Micro className="shrink-0 normal-case tracking-normal">{p.zonesLabel}</Micro>
        <span
          className="h-px min-w-4 flex-1 bg-[color:var(--color-card-border)]"
          aria-hidden="true"
        />
        <span className="shrink-0 text-2xs text-[color:var(--color-label)]">{p.zonesNote}</span>
      </div>

      {/* Reparto por zonas — rampa --color-zone-1…5, nunca lima */}
      <div className="mt-2.5 flex h-[26px] gap-[3px] overflow-hidden">
        {p.zones.map((z) => (
          <span
            key={z.zone}
            // Tinta INVARIANTE sobre la zona. Escribía con `--color-surface`, que es blanco
            // en los temas claros: blanco sobre el verde de Z1 da 1,5:1 y el rótulo no se
            // lee. El guard `ink:audit` no lo cazaba porque aquí el fondo va por `style`
            // inline y una expresión regular no puede seguirlo; la regla vive escrita aquí.
            // EL RÓTULO NO PARTE EL SEGMENTO.
            // Sin `truncate`, a 360 px «Z4 9 %» se rompía en dos líneas dentro de un
            // segmento de 30 px: el texto se salía por abajo y la barra dejaba de medir
            // 26 px de alto. El Figma resuelve lo mismo dejando su segmento más estrecho
            // (`19681:28342`, 25 px) SIN rótulo. Aquí se recorta, y el nombre completo
            // sigue estando en el `title`.
            className="flex items-center justify-center overflow-hidden truncate whitespace-nowrap rounded-[var(--radius-sm)] px-1 text-2xs font-bold text-[color:var(--color-on-zone)]"
            style={{ width: `${z.pct}%`, background: ZONE_COLOR(z.zone) }}
            title={z.name || z.label || `Z${z.zone}`}
          >
            {z.label}
          </span>
        ))}
      </div>
    </Card>
  );
}

function PerfBlock({
  label,
  value,
  detail,
  highlight,
}: {
  label: string;
  value: string;
  detail: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Micro>{label}</Micro>
      <Text
        as="span"
        size="xl"
        weight="bold"
        family="display"
        className={cn(
          'leading-none',
          highlight ? 'text-[color:var(--color-olive)]' : 'text-[color:var(--color-text-strong)]',
        )}
      >
        {value}
      </Text>
      <span className="text-2xs text-[color:var(--color-label)]">{detail}</span>
    </div>
  );
}

// ─── Feed (898×224, filas compactas) ──────────────────────────────────────

function FeedCard({ posts }: { posts: HomeFeedPost[] }) {
  const t = useDict(HOME_DICTIONARIES);
  const [tab, setTab] = useState(0);
  const TABS = [t.feed_following, t.feed_club, t.feed_popular];

  return (
    <Card className="p-5">
      <CardHeader
        title={t.feed_title}
        action={t.action_view_feed}
        href={ROUTES.app.feed()}
        eventId="home.widget.action"
      />
      <div className="mb-3 flex items-center gap-2">
        {TABS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setTab(i)}
            aria-pressed={i === tab}
            data-event-id="home.widget.action"
            className={cn(
              'rounded-full px-3 py-1.5 text-2xs font-bold transition-colors',
              i === tab
                ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <ul className="flex flex-col gap-2.5">
        {posts.map((post) => (
          <li
            key={post.id}
            className="flex flex-wrap items-center gap-3 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] px-3.5 py-3"
          >
            <Avatar initials={post.initials} color={post.color} size={34} />
            {/* `basis-40`: la columna de métricas de la derecha es `shrink-0`, así que sin
                una base el nombre se estrujaba hasta desbordar. Con ella, cuando no caben
                juntos, es la FILA la que se parte —el `li` ya es `flex-wrap`— y las
                métricas bajan enteras debajo. */}
            <div className="flex min-w-0 flex-1 basis-40 flex-col">
              <span className="flex min-w-0 flex-wrap items-baseline gap-x-2">
                <Text as="span" size="sm" weight="bold" tone="strong" truncate>
                  {post.author}
                </Text>
                <span className="truncate text-2xs text-[color:var(--color-label)]">
                  {post.meta}
                </span>
              </span>
              <Text as="span" size="xs" className="truncate text-[color:var(--color-text-muted)]">
                {post.title}
              </Text>
            </div>
            <div className="flex shrink-0 items-center gap-6">
              {post.metrics.map((m) => (
                <div key={m.label} className="flex flex-col items-end">
                  <Text as="span" size="sm" weight="bold" tone="strong" family="display">
                    {m.value}
                  </Text>
                  <Micro>{m.label}</Micro>
                </div>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-3 text-2xs text-[color:var(--color-label)]">
              <span className="flex items-center gap-1">
                <Icon name="heart" size={13} /> {post.likes}
              </span>
              <span className="flex items-center gap-1">
                <Icon name="message" size={13} /> {post.comments}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ─── Mis atletas (898×287) ────────────────────────────────────────────────

function CoachAthletesCard({
  data,
  onAction,
}: {
  data: HomeCoachAthletes;
  onAction: HomeViewProps['onAthleteAction'];
}) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="p-5">
      <CardHeader
        title={t.athletes_title}
        badge={<Pill>{data.activeLabel}</Pill>}
        action={t.action_view_all}
        href={ROUTES.app.athletes()}
        eventId="home.widget.action"
      />

      {data.alerts.length > 0 && (
        <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-danger)]/35 bg-[color:var(--color-danger-soft)]/40 p-3.5">
          <div className="mb-2.5 flex items-center gap-2">
            <Icon name="alert-triangle" size={13} className="text-[color:var(--color-danger)]" />
            <Micro className="text-[color:var(--color-danger)]">{data.attentionLabel}</Micro>
            <Pill tone="danger">{data.alerts.length}</Pill>
            <span className="h-px flex-1 bg-[color:var(--color-danger)]/20" aria-hidden="true" />
          </div>
          <ul className="flex flex-col gap-2">
            {data.alerts.map((a) => (
              <AlertRow key={a.id} alert={a} onAction={onAction} />
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {data.stats.map((s, i) => (
          <div
            key={s.key}
            className={cn(
              'flex flex-col gap-1',
              i > 0 && 'sm:border-l sm:border-[color:var(--color-card-border)] sm:pl-4',
            )}
          >
            <Text
              as="span"
              size="xl"
              weight="bold"
              family="display"
              className={cn(
                'leading-none',
                s.alert
                  ? 'text-[color:var(--color-danger)]'
                  : 'text-[color:var(--color-text-strong)]',
              )}
            >
              {s.value}
            </Text>
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="text-2xs text-[color:var(--color-label)]">{s.label}</span>
              {s.tag && <Pill tone="lime">{s.tag}</Pill>}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function AlertRow({
  alert,
  onAction,
}: {
  alert: HomeAthleteAlert;
  onAction: HomeViewProps['onAthleteAction'];
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-[var(--radius-icon)] bg-[color:var(--color-surface)] px-2.5 py-2">
      <Avatar initials={alert.initials} color={alert.color} size={34} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Text as="span" size="sm" weight="bold" tone="strong">
          {alert.name}
        </Text>
        <span className="truncate text-2xs text-[color:var(--color-danger)]">{alert.reason}</span>
      </div>
      <Sparkbars values={alert.spark} className="hidden h-[30px] w-[46px] shrink-0 sm:flex" />
      <button
        type="button"
        onClick={() => onAction(alert.id, alert.action)}
        data-event-id="home.widget.action"
        className={cn(CTA_GHOST, 'h-[33px]')}
      >
        {alert.actionLabel}
      </button>
    </li>
  );
}

/** Mini-onda de barras (4px de ancho, como en el Figma). */
function Sparkbars({ values, className }: { values: number[]; className?: string }) {
  const max = Math.max(...values, 1);
  return (
    <span className={cn('items-end justify-between gap-[3px]', className)} aria-hidden="true">
      {values.map((v, i) => (
        <span
          key={String(i)}
          className="w-[4px] rounded-full bg-[color:var(--color-border)]"
          style={{ height: `${Math.max(15, (v / max) * 100)}%` }}
        />
      ))}
    </span>
  );
}

// ─── Esta semana (446×419) ────────────────────────────────────────────────

/**
 * «Esta semana» — nodo 19681:28506.
 *
 * Se EXPORTA sólo para poder probarla. Es la pieza que más veces ha vuelto por estar mal, y
 * sin exportarla la única forma de comprobarla era montar el home entero con sus consultas:
 * una prueba que se rompe por cosas que no son esta tarjeta no protege esta tarjeta. No se
 * usa desde ningún otro sitio.
 */
export function WeekCard({ week }: { week: HomeWeek }) {
  const t = useDict(HOME_DICTIONARIES);
  const { data: sports } = useSportsQuery();
  const { data: disciplines } = useSportDisciplinesQuery();
  const todayIndex = week.days.findIndex((d) => d.today);

  /**
   * GUID de disciplina → pictograma del deporte, encadenando por el CATÁLOGO:
   * disciplina.sportId → deporte.code → `sportGlyphForCode(code)`.
   *
   * El mapeo va SIEMPRE por `code`, nunca por GUID: el catálogo de beta se cargó por CSV
   * y los GUID no son predecibles. Si el catálogo aún no ha llegado, o la disciplina no
   * está en él, o el FE no reconoce ese deporte, se devuelve `undefined` y NO se pinta
   * icono — nunca el glifo de otro deporte (`sport-presentation.ts:105-112`).
   */
  const glyphForDiscipline = (disciplineId: string): SportGlyphName | undefined => {
    const discipline = disciplines?.find((di) => di.id === disciplineId);
    if (!discipline) return undefined;
    const sport = sports?.find((sp) => sp.id === discipline.sportId);
    return sport ? sportGlyphForCode(sport.code) : undefined;
  };

  /**
   * Altura de barra = minutos del día sobre el PICO de la semana.
   *
   * Aquí había `Math.max(10, (v / Math.max(...volume, 1)) * 100)` sobre unos "minutos"
   * ya topados a 100 en el mapper. Ese suelo de 10 y ese `1` de denominador fabricaban
   * siete barras al 10 % en una semana entera sin entrenar. Sin datos no se pinta nada:
   * una barra que no representa ningún minuto no debe existir.
   */
  const peakMinutes = Math.max(0, ...week.volumeMinutes);

  return (
    <Card>
      {/* SIN «Ver mes». El nodo 19681:28506 no lleva accion en esta cabecera: la tarjeta
			    entera es un enlace a la programacion a traves de la fila de la proxima sesion,
			    y un segundo enlace arriba que va al mismo sitio solo compite consigo mismo. */}
      <Text as="h2" size="base" weight="semibold" tone="strong" family="display" className="mb-3">
        {t.week_title}
      </Text>

      {/* LA TIRA OCUPA EL ANCHO DE LA TARJETA, como en el nodo 19681:28506.
			    Estaba topada a 420 px dentro de una tarjeta de 457: la semana quedaba encogida
			    a la izquierda con 37 px de aire muerto a la derecha. En el Figma los siete dias
			    se reparten el ancho entero, cada uno `flex-1`. */}
      <div data-component-id="CMP-HOME-TiraSemana" className="flex w-full items-start gap-1">
        {week.days.map((d) => {
          // Un día sin disciplinas es un día SIN sesión: ni icono, ni caja gris, ni
          // número resaltado. Antes la condición era `d.sportIcon`, que el mapper
          // rellenaba siempre, así que "tiene sesión" era verdad los siete días.
          const hasSession = d.sportDisciplineIds.length > 0;
          const iconName = d.sportDisciplineIds
            .map(glyphForDiscipline)
            .find((name): name is SportGlyphName => name !== undefined);
          return (
            <div
              key={d.num}
              className={cn(
                // ALTURA FIJA. El nodo 19681:28509 da 88 px a las siete celdas, con el
                // icono a 8, la letra a 32 y el numero a 52 — posiciones, no apilado
                // elastico. Sin altura fija la tira medía 77 y las cajas quedaban
                // apretadas contra el numero.
                'flex h-[88px] min-w-0 flex-1 flex-col items-center justify-center gap-1.5 rounded-[var(--radius-lg)]',
                // LA CAJA DICE «AQUI HAY ALGO», no «esto ya esta hecho». Estaba
                // condicionada a `d.done`, asi que un dia planificado y un dia vacio se
                // pintaban igual — y distinguir eso es justo para lo que se mira la tira.
                // Que ya este hecho lo dice el icono, en negro en vez de gris.
                //
                // Y HOY NO LA LLEVA. En el Figma la celda del dia actual tiene el fondo de
                // la tarjeta —medido sobre el render: #FFFFFF, frente al #F6F6F7 de las
                // demas— porque el dia ya va marcado con el circulo lima. Con caja Y
                // circulo hay dos enfasis peleandose en la misma celda, que es la mancha
                // que se veia en pantalla.
                hasSession && !d.today && 'bg-[color:var(--color-surface-muted)]',
              )}
            >
              <span className="flex h-4 items-center" aria-hidden="true">
                {iconName ? (
                  // EL ICONO DICE SI YA LO HICISTE. En el Figma (19681:28509) el sabado
                  // lleva el corredor en GRIS y el lunes la mancuerna en negro: la sesion
                  // planificada y la ya hecha no se pintan igual. Con los dos al mismo
                  // tono, la tira no distingue lo hecho de lo pendiente — que es
                  // literalmente para lo que se mira.
                  <SportGlyph
                    name={iconName}
                    size={15}
                    className={
                      d.done
                        ? 'text-[color:var(--color-text-strong)]'
                        : 'text-[color:var(--color-label)]'
                    }
                  />
                ) : null}
              </span>
              <Micro>{d.label}</Micro>
              <span
                className={cn(
                  'flex size-7 items-center justify-center rounded-full font-display text-sm font-bold',
                  d.today
                    ? 'bg-[color:var(--color-primary)] font-extrabold text-[var(--color-on-primary)]'
                    : hasSession
                      ? 'text-[color:var(--color-text-strong)]'
                      : 'text-[color:var(--color-label)]',
                )}
              >
                {d.num}
              </span>
            </div>
          );
        })}
      </div>

      {/* LA FILA DE LA PROXIMA SESION SOLO SE PINTA SI HAY UNA.
			    Antes se pintaba siempre, con «Próxima / Sesión» escrito a mano en el mapper:
			    una fila pulsable que llevaba al calendario tuvieras algo hoy o no. */}
      {week.nextTitle ? (
        <Link
          href={ROUTES.app.season.programming()}
          data-event-id="home.widget.action"
          className="mt-4 flex items-center gap-3 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] p-3 transition-colors hover:bg-[color:var(--color-border-soft)]"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]">
            {/* EL PICTOGRAMA ES EL DEL DEPORTE DE ESA SESION, no una natacion fija.
					    Iba `<Icon name="swim">` clavado, asi que una tirada a pie salia con
					    el nadador. Si la disciplina no esta en el catalogo no se pinta glifo
					    de otro deporte: se pinta el generico de sesion. */}
            {(() => {
              const glifo = week.nextDisciplineId
                ? glyphForDiscipline(week.nextDisciplineId)
                : undefined;
              return glifo ? (
                <SportGlyph name={glifo} size={20} />
              ) : (
                <Icon name="session" size={20} />
              );
            })()}
          </span>
          <span className="flex min-w-0 flex-1 flex-col">
            <Micro>{week.nextLabel}</Micro>
            <Text as="span" size="sm" weight="bold" tone="strong" family="display" truncate>
              {week.nextTitle}
            </Text>
          </span>
          <Icon name="chevron" size={15} className="text-[color:var(--color-label)]" />
        </Link>
      ) : null}

      <Micro className="mt-4 block">{t.week_volume_label}</Micro>
      <div className="mt-2 grid h-[58px] grid-cols-7 items-end gap-1.5" aria-hidden="true">
        {week.volumeMinutes.map((v, i) => (
          <span key={String(i)} className="flex h-full items-end justify-center">
            {peakMinutes > 0 ? (
              <span
                className={cn(
                  'w-[18px] rounded-[var(--radius-sm)]',
                  i === todayIndex && v > 0
                    ? 'bg-[color:var(--color-primary)]'
                    : 'bg-[color:var(--color-border)]',
                )}
                // UN DIA DE CERO MINUTOS DEJA SU MARCA, no un hueco.
                //
                // Antes no se pintaba nada, y el grafico perdia el eje: con cuatro dias
                // vacios quedaban cuatro huecos y las barras flotando sin referencia de
                // donde empiezan. El Figma (19681:28559) le da 6 px de 60 a los dos dias
                // sin volumen — es la linea base del grafico, no un minuto inventado.
                //
                // El 6/60 del Figma se respeta como MINIMO en pixeles, no como
                // porcentaje: en porcentaje, un dia de 1 minuto en una semana de 200 se
                // pintaria igual que uno de cero.
                style={{
                  height: v > 0 ? `max(6px, ${(v / peakMinutes) * 100}%)` : '6px',
                }}
              />
            ) : null}
          </span>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-3 pt-1">
        {[
          { v: week.sessions, l: t.week_sessions },
          { v: week.time, l: t.week_time },
          { v: week.distance, l: t.week_distance },
        ].map((s, i) => (
          <div
            key={s.l}
            className={cn(
              'flex flex-col gap-0.5',
              i > 0 && 'border-l border-[color:var(--color-card-border)] pl-4',
            )}
          >
            <Text as="span" size="lg" weight="bold" tone="strong" family="display">
              {s.v}
            </Text>
            <span className="text-2xs text-[color:var(--color-label)]">{s.l}</span>
          </div>
        ))}
      </div>

      {/* `planPct === null` = no había NADA planificado esa semana. No es un 0 %: pintar
          el anillo vacío y «0 % del plan» acusa de incumplir un plan que no existía. */}
      {week.planPct !== null && (
        // SIN `border-t`. El nodo 19681:28584 no dibuja separador aqui: el anillo
        // cierra la tarjeta y una raya mas la parte en dos mitades que no significan
        // nada. Los separadores de esta tarjeta son los VERTICALES entre las tres
        // cifras, y esos si estan.
        <div className="mt-4 flex items-center justify-center gap-2 pt-1">
          <ProgressRing pct={week.planPct} />
          <Text as="span" size="sm" weight="bold" tone="strong">
            {week.planPct}% {t.week_plan_suffix}
          </Text>
        </div>
      )}
    </Card>
  );
}

// ─── Temporada (446×203) ──────────────────────────────────────────────────

function SeasonCard({ season }: { season: HomeSeason }) {
  const t = useDict(HOME_DICTIONARIES);
  const totalWeight = season.phases.reduce((acc, p) => acc + p.weight, 0) || 1;

  return (
    <Card>
      <CardHeader
        title={t.season_title}
        action={t.season_action}
        href={ROUTES.app.season.plan()}
        eventId="home.widget.action"
      />

      <div className="flex items-center gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-icon)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]">
          <Icon name="flag" size={17} />
        </span>
        <span className="flex min-w-0 flex-col">
          <Text as="span" size="base" weight="bold" tone="strong" family="display" truncate>
            {season.name}
          </Text>
          <span className="truncate text-2xs text-[color:var(--color-label)]">
            {season.dateLabel}
          </span>
        </span>
      </div>

      <div className="mt-4 flex items-center gap-3">
        {/* LA PILDORA DE FASE SOLO SI HAY FASE. El endpoint del home no manda fases
				    del macrociclo; con la lista vacia salia una pildora lima SIN TEXTO —un
				    rectangulo de color pegado al borde— porque `phases[0]?.label` era
				    `undefined` y `Pill` pintaba igual. */}
        {season.phases[season.phaseIndex]?.label ? (
          <Pill tone="lime">{season.phases[season.phaseIndex]?.label}</Pill>
        ) : null}
        <span className="h-px flex-1 bg-[color:var(--color-card-border)]" aria-hidden="true" />
        <Text as="span" size="xs" weight="bold" tone="strong" className="shrink-0">
          {season.weekLabel}
        </Text>
      </div>

      {/* Raíl de fases: el ancho de cada segmento es su duración real.
			    Sin fases NO se pinta: un rail vacio es una franja gris de 26 px que ocupa
			    sitio y no dice nada. */}
      {season.phases.length > 0 ? (
        <div className="mt-3 flex h-[26px] gap-1">
          {season.phases.map((phase, i) => {
            const current = i === season.phaseIndex;
            return (
              <span
                key={`${phase.label}-${i}`}
                style={{ width: `${(phase.weight / totalWeight) * 100}%` }}
                className={cn(
                  'flex items-center justify-center overflow-hidden rounded-[var(--radius-sm)] px-1 text-2xs font-bold',
                  current
                    ? 'bg-[color:var(--color-primary)] text-[var(--color-on-primary)]'
                    : i < season.phaseIndex
                      ? 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]'
                      : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-label)]',
                )}
              >
                <span className="truncate">{phase.label}</span>
              </span>
            );
          })}
        </div>
      ) : null}

      <div className="mt-3 flex items-center gap-3">
        <span className="shrink-0 text-2xs text-[color:var(--color-label)]">
          {season.progressLabel}
        </span>
        <span className="h-px flex-1 bg-[color:var(--color-card-border)]" aria-hidden="true" />
        <span className="shrink-0 text-2xs font-bold text-[color:var(--color-text-strong)]">
          {season.weekCounter}
        </span>
      </div>
    </Card>
  );
}

// ─── Negocio (446×245) ────────────────────────────────────────────────────

function BusinessCard({ business: b }: { business: HomeBusiness }) {
  const t = useDict(HOME_DICTIONARIES);
  const max = Math.max(...b.spark, 1);
  return (
    <Card>
      <CardHeader
        title={t.business_title}
        action={t.action_view_summary}
        href={ROUTES.app.business.dashboard()}
        eventId="home.widget.action"
      />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-1">
          <Micro>{b.revenueLabel}</Micro>
          <span className="flex items-baseline gap-2">
            <Text
              as="span"
              size="2xl"
              weight="bold"
              tone="strong"
              family="display"
              className="leading-none"
            >
              {b.revenueValue}
            </Text>
            <Pill tone="lime">{b.revenueDelta}</Pill>
          </span>
        </div>
        <span className="flex h-10 shrink-0 items-end gap-1" aria-hidden="true">
          {b.spark.map((v, i) => (
            <span
              key={String(i)}
              className={cn(
                'w-2.5 rounded-[var(--radius-sm)]',
                i === b.spark.length - 1
                  ? 'bg-[color:var(--color-primary)]'
                  : 'bg-[color:var(--color-border)]',
              )}
              style={{ height: `${Math.max(12, (v / max) * 100)}%` }}
            />
          ))}
        </span>
      </div>

      <ul className="mt-4 flex flex-col gap-2">
        {b.rows.map((row) => (
          <li
            key={row.key}
            className="flex items-center gap-3 rounded-[var(--radius-icon)] border border-[color:var(--color-card-border)] px-3 py-2.5"
          >
            <Icon name="euro" size={14} className="shrink-0 text-[color:var(--color-label)]" />
            <Text
              as="span"
              size="xs"
              className="min-w-0 flex-1 truncate text-[color:var(--color-text)]"
            >
              {row.label}
            </Text>
            {row.badge && <Pill tone="danger">{row.badge}</Pill>}
            <Text as="span" size="sm" weight="bold" tone="strong" className="shrink-0">
              {row.value}
            </Text>
          </li>
        ))}
      </ul>
    </Card>
  );
}

// ─── Mensajes (446×448) ───────────────────────────────────────────────────

function MessagesCard({
  messages,
  onSend,
}: {
  messages: HomeMessage[];
  onSend: (text: string) => void;
}) {
  const t = useDict(HOME_DICTIONARIES);
  const [draft, setDraft] = useState('');
  // LOS FILTROS SALEN DE LO QUE HAY, NO DE UNA LISTA FIJA.
  //
  // Estaban clavados a «Todos · Coach · Clubs · Sistema» y —peor— NO FILTRABAN NADA:
  // `setFilter(i)` cambiaba el estado y la lista se pintaba entera igual. Cuatro botones
  // que se encienden y no hacen nada.
  //
  // Ahora las pestañas son los roles que REALMENTE hay en tus hilos (`tag`, que viene de
  // `participant.roleLabel`). Así ninguna pestaña puede salir vacía, y si sólo tienes
  // hilos de una clase no se pinta ninguna: elegir entre una sola opción no es elegir.
  const [filtro, setFiltro] = useState<string | null>(null);
  const etiquetas = [...new Set(messages.map((m) => m.tag).filter(Boolean))];
  const visibles = filtro ? messages.filter((m) => m.tag === filtro) : messages;
  const unread = messages.filter((m) => m.unread).length;

  const send = () => {
    const text = draft.trim();
    if (!text) return;
    onSend(text);
    setDraft('');
  };

  return (
    <Card>
      <CardHeader
        title={t.messages_title}
        badge={unread > 0 ? <UnreadDot count={unread} /> : undefined}
        action={t.action_view_all}
        href={ROUTES.app.messages()}
        eventId="home.widget.action"
      />

      {etiquetas.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {[null, ...etiquetas].map((etq) => (
            <button
              key={etq ?? 'todos'}
              type="button"
              onClick={() => setFiltro(etq)}
              aria-pressed={etq === filtro}
              data-event-id="home.widget.action"
              className={cn(
                'rounded-full px-3 py-1.5 text-2xs font-bold transition-colors',
                etq === filtro
                  ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                  : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
            >
              {etq ?? t.msg_all}
            </button>
          ))}
        </div>
      )}

      {/* LA FILA ENSEÑA QUIÉN ESCRIBE. Pintaba SÓLO el texto: `from`, `initials`,
			    `tag`, `time` y `unread` están en el contrato y no se usaban ninguno, así que
			    tres mensajes de tres personas distintas se leían como tres frases sueltas
			    sin saber de quién era ninguna. */}
      <ul className="flex flex-col gap-2">
        {visibles.map((m) => (
          <li key={m.id}>
            <Link
              href={ROUTES.app.messages()}
              data-event-id="home.widget.action"
              className="flex flex-col gap-1.5 rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] p-3 transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-inset)] text-2xs font-bold text-[color:var(--color-text-strong)]"
                >
                  {m.initials}
                </span>
                <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)]">
                  {m.from}
                </span>
                {m.tag && (
                  <span className="shrink-0 rounded-[var(--radius-pill)] bg-[color:var(--color-surface-inset)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)]">
                    {m.tag}
                  </span>
                )}
                <span className="flex-1" aria-hidden="true" />
                <span className="shrink-0 text-2xs text-[color:var(--color-label)]">{m.time}</span>
                {m.unread && (
                  <span
                    className="size-2 shrink-0 rounded-full bg-[color:var(--color-primary)]"
                    aria-label={['Sin', 'leer'].join(' ')}
                  />
                )}
              </span>

              <Text as="span" size="xs" className="text-[color:var(--color-text)]">
                {m.preview}
              </Text>

              {m.attachment && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-md)] border border-[color:var(--color-card-border)] px-2 py-1 text-2xs font-medium text-[color:var(--color-text-muted)]">
                  <Icon name="calendar" size={11} />
                  {m.attachment}
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>

      <div className="mt-3 flex items-center gap-2.5 border-t border-[color:var(--color-card-border)] pt-3">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              send();
            }
          }}
          placeholder={t.msg_placeholder}
          aria-label={t.msg_send_aria}
          className="h-10 min-w-0 flex-1 rounded-full bg-[color:var(--color-surface-inset)] px-4 text-xs text-[color:var(--color-text-strong)] placeholder:text-[color:var(--color-label)] focus:outline-none"
        />
        <button
          type="button"
          onClick={send}
          disabled={!draft.trim()}
          aria-label={t.msg_send_aria}
          data-event-id="home.message.send"
          className="flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] transition-opacity hover:opacity-90 disabled:opacity-30"
        >
          <Icon name="arrow-right" size={15} />
        </button>
      </div>
    </Card>
  );
}

function UnreadDot({ count }: { count: number }) {
  return (
    <span className="flex size-[18px] items-center justify-center rounded-full bg-[color:var(--color-danger)] text-3xs font-bold text-[color:var(--color-surface)]">
      {count}
    </span>
  );
}

// ─── Banda inferior ───────────────────────────────────────────────────────

function ObjectivesCard({
  objectives,
  globalPct,
}: {
  objectives: HomeObjective[];
  globalPct?: number;
}) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card>
      <CardHeader
        title={t.objectives_title}
        badge={
          typeof globalPct === 'number' ? <Pill tone="lime">{globalPct} % global</Pill> : undefined
        }
        action={t.action_edit}
        href={ROUTES.app.season.plan()}
        eventId="home.widget.action"
      />
      <ul className="flex flex-col gap-4">
        {objectives.map((o) => (
          <li key={o.id} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <Text as="span" size="sm" weight="bold" tone="strong">
                {o.label}
              </Text>
              <Text as="span" size="sm" weight="bold" tone="strong" family="display">
                {o.pct} %
              </Text>
            </div>
            <Bar pct={o.pct} />
            <span className="text-2xs text-[color:var(--color-label)]">
              {o.detail ?? o.caption}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function NextEventCard({ event }: { event: HomeNextEvent }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={t.event_title}
        action={t.action_discover}
        href={ROUTES.app.socialTraining.challenges()}
        eventId="home.widget.action"
      />
      <div className="flex items-center gap-3.5">
        <span className="flex size-[52px] shrink-0 flex-col items-center justify-center rounded-[var(--radius-lg)] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]">
          <span className="font-display text-lg font-bold leading-none">{event.day}</span>
          <span className="text-3xs font-bold tracking-[0.5px]">{event.month}</span>
        </span>
        <span className="flex min-w-0 flex-col gap-1">
          <Text as="span" size="base" weight="bold" tone="strong" family="display" truncate>
            {event.title}
          </Text>
          <span className="flex items-center gap-1 truncate text-2xs text-[color:var(--color-label)]">
            <Icon name="map-pin" size={11} />
            {event.location}
          </span>
        </span>
      </div>

      <div className="mt-auto flex flex-wrap items-center gap-3 pt-4">
        <span className="flex items-center">
          {event.attendees.map((a, i) => (
            <Avatar
              key={a.initials}
              initials={a.initials}
              color={a.color}
              size={28}
              className="border-2 border-[color:var(--color-surface)]"
            />
          ))}
        </span>
        <span className="min-w-0 flex-1 truncate text-2xs text-[color:var(--color-label)]">
          {event.attendeesLabel}
        </span>
        {event.statusLabel && <Pill tone="lime">{event.statusLabel}</Pill>}
      </div>
    </Card>
  );
}

function CommunityCard({ community: c }: { community: HomeCommunity }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={t.community_title}
        action={t.action_view_all_short}
        href={ROUTES.app.socialTraining.challenges()}
        eventId="home.widget.action"
      />
      <div className="rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] p-3">
        <div className="flex items-center gap-2">
          <Icon name="zap" size={14} className="text-[color:var(--color-text-strong)]" />
          <Text as="span" size="sm" weight="bold" tone="strong" className="min-w-0 flex-1 truncate">
            {c.challengeTitle}
          </Text>
          <span className="shrink-0 rounded-full border border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] px-2 py-0.5 text-3xs font-bold text-[color:var(--color-olive)]">
            {c.challengeStatus}
          </span>
        </div>
        <Bar pct={c.progressPct} className="mt-2.5 h-1.5" />
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <Text as="span" size="sm" weight="bold" tone="strong" family="display">
            {c.progressLabel}
          </Text>
          <span className="text-2xs text-[color:var(--color-label)]">{c.participantsLabel}</span>
        </div>
      </div>
      <div className="mt-auto flex flex-col gap-0.5 pt-3">
        <Micro>{c.clubLabel}</Micro>
        <Text as="span" size="xs" className="text-[color:var(--color-text)]">
          {c.clubValue}
        </Text>
      </div>
    </Card>
  );
}

// ─── Tira de dispositivos ─────────────────────────────────────────────────

function DevicesStrip({ devices, syncLabel }: { devices: HomeDevice[]; syncLabel?: string }) {
  const t = useDict(HOME_DICTIONARIES);
  return (
    <Card className="mt-5 flex flex-wrap items-center gap-3 px-4 py-3">
      <Micro className="shrink-0">{t.devices_title}</Micro>
      <div className="flex flex-wrap items-center gap-2">
        {devices.map((d) => (
          <span
            key={d.id}
            title={d.detail}
            className={cn(
              'inline-flex items-center gap-2 rounded-full border border-[color:var(--color-border)] py-1.5 pl-3 pr-2.5 text-2xs font-bold',
              d.connected
                ? 'text-[color:var(--color-text-strong)]'
                : 'text-[color:var(--color-label)]',
            )}
          >
            <Icon name={d.icon} size={13} />
            {/* «garmin» y «strava» son el `provider` del backend, en minusculas: es
						    un identificador, no un nombre propio. En la tira salian escritos
						    tal cual, al lado de rotulos que si van capitalizados. */}
            {d.name.charAt(0).toUpperCase() + d.name.slice(1)}
            <span
              className={cn(
                'size-1.5 rounded-full',
                d.connected ? 'bg-[color:var(--color-success)]' : 'bg-[color:var(--color-border)]',
              )}
              aria-hidden="true"
            />
          </span>
        ))}
        <Link
          href={ROUTES.app.settings.integrations()}
          className="inline-flex items-center gap-1 rounded-full border border-dashed border-[color:var(--color-border)] px-3 py-1.5 text-2xs font-bold text-[color:var(--color-text-muted)] transition-colors hover:text-[color:var(--color-text-strong)]"
        >
          <Icon name="plus" size={12} /> {t.devices_add}
        </Link>
      </div>
      <span className="hidden h-px flex-1 bg-[color:var(--color-card-border)] md:block" />
      {/* LA FECHA, LEGIBLE. Aqui se pintaba `syncLabel` EN CRUDO y el mapper manda un
			    ISO: en la tira salia escrito `2026-08-27T17:43:13.727Z`. El propio mapper lo
			    dice —«quien la pinta decide como se lee»— y aqui no se decidia nada. */}
      {syncLabel && (
        <span className="shrink-0 text-2xs text-[color:var(--color-label)]">
          {t.devices_last_sync.replace('{when}', hace(syncLabel))}
        </span>
      )}
      <Link
        href={ROUTES.app.settings.integrations()}
        data-event-id="home.widget.action"
        className="flex shrink-0 items-center gap-1 text-2xs font-medium text-[color:var(--color-label)] transition-colors hover:text-[color:var(--color-text-strong)]"
      >
        {t.devices_manage}
        <Icon name="chevron" size={11} />
      </Link>
    </Card>
  );
}

// ─── Gráficos ─────────────────────────────────────────────────────────────

function ProgressRing({ pct, size = 30 }: { pct: number; size?: number }) {
  const stroke = 4.5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-surface-inset)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--color-text-strong)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${(c * Math.min(100, Math.max(0, pct))) / 100} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
    </svg>
  );
}

function TridimensionalLoadChart({
  neuromuscular,
  cardiovascular,
  metabolic,
}: {
  neuromuscular: number[];
  cardiovascular: number[];
  metabolic: number[];
}) {
  const all = [...neuromuscular, ...cardiovascular, ...metabolic];
  const min = Math.min(...all);
  const max = Math.max(...all, min + 1);
  const map = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = (i / Math.max(1, vals.length - 1)) * 100;
        const y = 92 - ((v - min) / (max - min)) * 84;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  return (
    <svg
      className="h-[110px] w-full"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <polyline
        points={map(neuromuscular)}
        fill="none"
        stroke="var(--color-lime-500)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polyline
        points={map(cardiovascular)}
        fill="none"
        stroke="var(--color-amber-600)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polyline
        points={map(metabolic)}
        fill="none"
        stroke="var(--color-blue-500)"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────

function HomeSkeleton() {
  const box =
    'animate-pulse rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]';
  return (
    <div className="flex w-full flex-col gap-5">
      <div className={cn(box, 'h-[47px]')} />
      <div className={cn(box, 'h-[55px]')} />
      {/* Mismo alto y misma forma que la banda de verdad —UN bloque, no cinco— porque un
          esqueleto de otra silueta provoca un salto de layout al resolver la query. */}
      <div className={cn(box, 'h-[66px] rounded-[var(--radius-lg)]')} />
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,898fr)_446fr]">
        <div className="flex flex-col gap-5">
          {[248, 280, 192].map((h) => (
            <div key={h} className={box} style={{ height: h }} />
          ))}
        </div>
        <div className="flex flex-col gap-5">
          {[419, 203].map((h) => (
            <div key={h} className={box} style={{ height: h }} />
          ))}
        </div>
      </div>
    </div>
  );
}
