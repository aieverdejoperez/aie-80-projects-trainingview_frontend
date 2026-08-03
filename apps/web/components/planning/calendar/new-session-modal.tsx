'use client';
// R011 Calendar — modal de creación rápida (Radix Dialog: focus-trap + Escape automáticos).
// Estructura: 1) Header título · 2) TIPO · 3) DEPORTE → MODALIDAD (catálogo real, en
// cascada) · 4) BIBLIOTECA de sesiones · 5) Footer CTA. Tras CREAR → step form.
//
// FLUJO REAL: al crear se envía un único POST /activities con la información
// prescriptiva dentro de `sessionPlan`. El backend conserva ese snapshot sin crear
// un SessionPlan de la jerarquía ni asociarlo a un microciclo.
// El selector se alimenta de GET /sports-catalog/{sports,disciplines} y mapea por
// `code` (nunca GUID local). Ese catálogo es dato de referencia transversal y vive en
// `@/shared/sports-catalog`, no en planning: B1 impedía que otras features lo usaran
// desde donde estaba. Error del backend → banner visible; doble-submit
// bloqueado (isPending + guarda de reentrada). Este cableado entre features
// (activities + seasons + library) vive aquí en components/ a propósito (B1).
//
// SELECTOR EN CASCADA (2026-07-28, reaplicado 2026-07-29). Antes el campo rotulado
// "Deporte" listaba las 46 MODALIDADES del catálogo, planas y sin agrupar: "Acuatlón,
// Asfalto, Body Pump, Campo a través, Ciclocross, Gravel, HIIT, MTB, Spinning, TRX…"
// bajo una etiqueta que promete deportes. Ahora se elige primero el DEPORTE y después
// su MODALIDAD (filtrada por `sportId`). Lo que se persiste sigue siendo el
// `sportDisciplineId` de la modalidad: sólo cambia cómo se llega hasta él. De paso la
// identidad visual queda más limpia — el pictograma y el color salen del deporte padre,
// que ahora es una elección explícita del usuario y no una deducción a partir de la
// modalidad.
//
// NINGÚN FALLBACK A 'running'. Ni en el icono, ni en el color, ni —sobre todo— en el
// `sportDisciplineId` que se PERSISTE. Un deporte o una modalidad que el frontend no
// reconoce se presenta NEUTRO (pictograma genérico + NEUTRAL_SPORT_COLOR); nunca con la
// identidad de otro. La regla y su porqué viven en `shared/sports-catalog/
// sport-presentation.ts`. Los deportes, sus nombres y sus colores salen del catálogo:
// aquí no hay ni un GUID ni un color de deporte escritos a mano.

// figma-frame: 17198:25851 (Nueva sesión modal — Centrado Perfecto, Grid Deportes,
// Biblioteca Ampliada & Invalidation de Calendario)
// Especificación exacta:
// 1. Centrado en pantalla: `top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2`.
// 2. Sección Deporte: rejilla de 4 columnas.
// 3. Sección Biblioteca: Ampliada 1:1 con scroll.
// 4. Integración Real FE ↔ BE: la invalidación de cache de TanStack Query la hace la
//    propia mutación de alta (useCreateActivityMutation), que es su dueña.

import { useCreateActivityMutation } from '@/features/planning/activities';
import { useActiveSeason, useOwnedSeasons } from '@/features/planning/seasons';
import { resolveSeasonIdFromSlug } from '@/features/planning/seasons/lib/season-slug';
import {
  type SessionStatus,
  type TrainingSessionSummary,
  useSessionsQuery,
} from '@/features/planning/sessions';
import type { ActivityType } from '@/lib/data/calendar-types';
import { getActivityMeta, isoDate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import {
  type AthleteIntensityZone,
  athleteIntensityZoneCode,
  useAthleteProfileQuery,
} from '@/shared/athlete-profile';
import {
  NEUTRAL_SPORT_COLOR,
  type SportDiscipline,
  normalizeSportCode,
  sportColor,
  sportGlyphForCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { SportGlyph, type SportGlyphName } from '@/shared/ui/primitives/sport-glyph';
import * as Dialog from '@radix-ui/react-dialog';
import { Activity, Apple, ArrowLeft, Brain, Hand, Heart, Layers, Plus, X } from 'lucide-react';
import { useParams } from 'next/navigation';
import type React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';

type LaneRestriction = 0 | 1 | 2;

interface NewSessionModalProps {
  open: boolean;
  initialDate?: string;
  initialActivity?: { type: ActivityType; label: string };
  /**
   * Modalidad de una sesión que YA existe (apertura en modo edición): preselecciona su
   * deporte padre y ella misma. Se resuelve contra el catálogo COMPLETO —incluidas las
   * modalidades dadas de baja—, porque perder la selección al editar una sesión vieja
   * sería peor defecto que el que arregla la cascada. Ver `preselection`.
   */
  initialSportDisciplineId?: string;
  /** Si se indica, el modal sólo expone actividades del carril correspondiente:
   *  0 = deportes, 1 = recuperación + profesional, 2 = nutrición. */
  restrictToLane?: LaneRestriction;
  onClose: () => void;
}

// Mapeo VISUAL `code` del catálogo real → vocabulario del editor (ActivityType: filtro
// de biblioteca y campos del formulario). La clave de mapeo es SIEMPRE el `code` del
// catálogo (spec R12: el catálogo de beta se cargó por CSV, los GUID no son
// predecibles). Las claves se normalizan con la misma regla que el backend usa para
// derivar el code del nombre (`CatalogCode.Slugify`), porque lo que llega en beta es
// `natacion`, no `swimming`.
const DISCIPLINE_CODE_TO_TYPE: Record<string, ActivityType> = {
  // Slugs en inglés — vocabulario de los fixtures MSW.
  swimming: 'swimming',
  'swimming-open-water': 'swimming',
  running: 'running',
  'cycling-road': 'cycling-road',
  'cycling-mtb': 'cycling',
  cycling: 'cycling',
  strength: 'strength',
  triathlon: 'brick',
  'trail-running': 'trail',
  trail: 'trail',
  // Codes reales de beta, derivados del nombre en español.
  natacion: 'swimming',
  'natacion-en-piscina': 'swimming',
  'aguas-abiertas': 'swimming',
  carrera: 'running',
  ciclismo: 'cycling',
  'ciclismo-en-ruta': 'cycling-road',
  fuerza: 'strength',
  triatlon: 'brick',
};

/**
 * ActivityType de una disciplina, o `undefined` si el editor no la reconoce.
 *
 * ANTES caía a `?? 'running'`: como los codes reales llegan en español, NINGUNA
 * disciplina casaba y TODAS se trataban como running — no solo en los iconos, también
 * en el deporte que se graba en la sesión. Kayak y canoa, que ni siquiera tienen
 * ActivityType propio, se guardaban literalmente como carreras a pie.
 *
 * `undefined` es una respuesta legítima: la disciplina sigue siendo seleccionable y
 * creable (al backend viaja su uuid real), simplemente se presenta neutra.
 */
function disciplineActivityType(code: string): ActivityType | undefined {
  return DISCIPLINE_CODE_TO_TYPE[normalizeSportCode(code)];
}

/**
 * Pictograma de una tesela. Sin glyph reconocido pinta el icono genérico — nunca el de
 * otro deporte.
 */
function SportTileGlyph({
  glyph,
  size = 16,
  className,
}: {
  glyph: SportGlyphName | undefined;
  size?: number;
  className?: string;
}) {
  if (!glyph) {
    return (
      <Activity
        size={size}
        strokeWidth={2.5}
        className={className}
        data-sport-glyph="generic"
        aria-hidden
      />
    );
  }
  return <SportGlyph name={glyph} size={size} className={className} data-sport-glyph={glyph} />;
}

/**
 * A partir de cuántas modalidades el selector trae buscador.
 *
 * 10 y no otro número: en el catálogo de beta el deporte más poblado tiene 15
 * modalidades y el siguiente 7, así que el umbral cae en el hueco real de la
 * distribución — sólo el que de verdad obliga a rebuscar estrena buscador, y ninguna
 * lista corta paga el ruido de un campo de texto de más. En una lista de ~10 teselas a
 * dos o tres columnas se lee todo de un vistazo: escribir sería más lento que mirar.
 * No hay paginación a propósito: la cascada ya baja el máximo de 46 a 15, y paginar un
 * desplegable de 15 obliga a recordar en qué página estaba lo que buscabas.
 * Como el catálogo se edita desde el back-office y puede crecer, el buscador aparece
 * solo cuando hace falta en vez de no existir.
 */
const MODALITY_SEARCH_THRESHOLD = 10;

/** Deporte ofrecido por el selector, ya resuelto a presentación (glyph + color). */
interface SportOption {
  id: string;
  label: string;
  glyph: SportGlyphName | undefined;
  color: string;
}

/** Selección del par deporte → modalidad. `disciplineId` null = deporte sin modalidad aún. */
interface SportSelection {
  sportId: string | null;
  disciplineId: string | null;
}

const EMPTY_SELECTION: SportSelection = { sportId: null, disciplineId: null };

type ModalStep = 'browse' | 'form';

/** Cápsulas de estado de la biblioteca. */
type LibraryFilterState = 'planificada' | 'programada' | 'realizada';

/**
 * Fila de la biblioteca, derivada de una sesión prescriptiva REAL del atleta
 * (`GET /training-sessions`).
 */
interface LibraryRow {
  /** Id real de la sesión. Viaja como `sessionId` al crear la actividad. */
  id: string;
  name: string;
  /** Code del deporte de la sesión, en el vocabulario del editor (`running`, `swimming`…). */
  sport: string;
  durationMin?: number;
  description?: string;
  status: SessionStatus;
}

/**
 * Estado del dominio → cápsula de la biblioteca.
 *
 * `skipped` no tiene cápsula a propósito: una sesión descartada no es material
 * reutilizable, y meterla bajo "Realizada" diría que se hizo. Se queda fuera del
 * listado en vez de mentir sobre su estado.
 */
const SESSION_STATE_GROUP: Record<SessionStatus, LibraryFilterState | null> = {
  draft: 'planificada',
  assigned: 'programada',
  confirmed: 'programada',
  completed: 'realizada',
  skipped: null,
};

/** Subtítulo de la fila: la fecha de la sesión y, si los tiene, sus bloques. */
function libraryRowDescription(session: TrainingSessionSummary): string | undefined {
  const blocks =
    session.blockCount > 0
      ? `${session.blockCount} ${session.blockCount === 1 ? 'bloque' : 'bloques'}`
      : undefined;
  return [session.date, blocks].filter(Boolean).join(' · ') || undefined;
}

function toLibraryRow(session: TrainingSessionSummary): LibraryRow {
  return {
    id: session.id,
    // Una sesión sin título se rotula por su deporte y fecha: nunca en blanco, y
    // nunca con un título inventado que luego se grabaría en la actividad.
    name: session.title?.trim() || `Sesión ${session.date}`,
    sport: session.sportId,
    durationMin: session.durationMin,
    description: libraryRowDescription(session),
    status: session.status,
  };
}

interface TipoDef {
  id: string;
  label: string;
  icon: React.ElementType;
}

const TIPOS: ReadonlyArray<TipoDef> = [
  { id: 'deporte', label: 'Deporte', icon: Activity },
  { id: 'nutrition', label: 'Nutrición', icon: Apple },
  { id: 'physio', label: 'Fisioterapia', icon: Hand },
  { id: 'psychology', label: 'Psicología', icon: Brain },
  { id: 'recovery', label: 'Recovery', icon: Heart },
];

// Hueco por defecto del alta (HH:mm): mismo criterio que el drag&drop del calendario,
// que programa a las 09:00Z.
const START_HOUR_UTC = '09:00';

const CATALOG_UNAVAILABLE_MESSAGE =
  'El catálogo de deportes no está disponible: no se pueden crear sesiones ahora mismo.';

function formatHeaderDate(dateStr: string): string {
  if (!dateStr) return '';
  const dateObj = new Date(`${dateStr}T00:00:00Z`);
  const weekday = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    timeZone: 'UTC',
  }).format(dateObj);
  const day = dateObj.getUTCDate();
  const month = new Intl.DateTimeFormat('es-ES', {
    month: 'short',
    timeZone: 'UTC',
  }).format(dateObj);
  const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const cleanMonth = month.replace('.', '');
  const capMonth = cleanMonth.charAt(0).toUpperCase() + cleanMonth.slice(1);
  return `${capWeekday} · ${day} ${capMonth}`;
}

/**
 * Tinte de las filas de la biblioteca. Sale del COLOR DEL CATÁLOGO del deporte elegido
 * (`colorHex`), no de una paleta escrita en el frontend: la que había aquí era una
 * segunda fuente de verdad para el color de los deportes y se contradecía con el
 * back-office en cuanto alguien cambiaba un color.
 */
interface SportStateTheme {
  mainColor: string;
  softBg: string;
}

function sportStateTheme(color: string): SportStateTheme {
  return {
    mainColor: color,
    softBg: `color-mix(in oklch, ${color} 12%, transparent)`,
  };
}

export function NewSessionModal({
  open,
  initialDate,
  initialActivity,
  initialSportDisciplineId,
  restrictToLane,
  onClose,
}: NewSessionModalProps) {
  // Catálogo REAL (GET /sports-catalog/{disciplines,sports}): la única fuente del
  // selector. Sin catálogo no hay sportDisciplineId que enviar → el modal lo dice y no
  // deja crear (nada de GUIDs inventados). Los DEPORTES ya no son sólo la fuente del
  // color: son el primer escalón de la cascada, así que sin ellos no hay selector.
  const disciplinesQuery = useSportDisciplinesQuery('selectable');
  const sportsQuery = useSportsQuery('selectable');
  const athleteProfileQuery = useAthleteProfileQuery();

  const allDisciplines = useMemo(() => disciplinesQuery.data ?? [], [disciplinesQuery.data]);

  /**
   * Par deporte→modalidad preseleccionado al abrir. En creación va VACÍO a propósito
   * (ver `sportSelection`); sólo hay preselección si el modal se abre sobre una sesión
   * que ya existe. Se busca en el catálogo COMPLETO, sin filtrar por `isActive`: si la
   * modalidad de esa sesión se dio de baja después, seguirá viéndose y seleccionada.
   */
  const preselection: SportSelection = useMemo(() => {
    if (!initialSportDisciplineId) return EMPTY_SELECTION;
    const discipline = allDisciplines.find(
      (d: SportDiscipline) => d.id === initialSportDisciplineId,
    );
    return discipline
      ? { sportId: discipline.sportId, disciplineId: discipline.id }
      : EMPTY_SELECTION;
  }, [allDisciplines, initialSportDisciplineId]);

  // Modalidades ofrecibles: las activas del catálogo, más la de la sesión que se está
  // editando aunque esté de baja (no se puede perder una selección ya grabada).
  const disciplines = useMemo(
    () =>
      allDisciplines.filter(
        (d: SportDiscipline) => d.isActive || d.id === preselection.disciplineId,
      ),
    [allDisciplines, preselection.disciplineId],
  );

  const disciplinesBySport = useMemo(() => {
    const bySport = new Map<string, SportDiscipline[]>();
    for (const discipline of disciplines) {
      const list = bySport.get(discipline.sportId);
      if (list) list.push(discipline);
      else bySport.set(discipline.sportId, [discipline]);
    }
    return bySport;
  }, [disciplines]);

  /**
   * Deportes que el selector ofrece.
   *
   * Un deporte SIN NINGUNA modalidad activa no se ofrece. En el catálogo de beta le
   * pasó a Piragüismo y a Trailrunning: como la actividad se graba contra la modalidad,
   * elegirlos dejaría al usuario atrapado ante una lista vacía y sin forma de
   * continuar. Ofrecer un deporte que no puede completar el flujo es prometer algo que
   * no se puede cumplir, así que se queda fuera.
   *
   * ⚠️ Esto es la contención, no el arreglo. La solución de fondo es de BACKEND:
   * sembrar modalidades para esos deportes en el catálogo de SportsCatalog (ya se hizo
   * para Piragüismo y Trailrunning). Mientras un deporte no las tenga, no existe a
   * efectos de alta y el frontend no puede inventarlas.
   *
   * Excepción: el deporte preseleccionado (edición) se ofrece siempre, aunque su única
   * modalidad esté de baja — su lista nunca sale vacía porque `disciplines` la incluye.
   *
   * Un deporte con modalidades pero ausente de `sports` queda fuera: sin su nombre sólo
   * podríamos rotularlo con el GUID, y eso no es una opción presentable.
   */
  const sportOptions: SportOption[] = useMemo(
    () =>
      (sportsQuery.data ?? [])
        .filter((sport) => sport.isActive || sport.id === preselection.sportId)
        .filter((sport) => (disciplinesBySport.get(sport.id)?.length ?? 0) > 0)
        .map((sport) => ({
          id: sport.id,
          label: sport.name,
          // Identidad visual del DEPORTE padre: pictograma por `code` y color por
          // `colorHex`. Ninguno de los dos cae a otro deporte — sin glyph o sin color
          // válido, la tesela se pinta neutra (ver `shared/sports-catalog`).
          glyph: sportGlyphForCode(sport.code),
          color: sportColor(sport),
        })),
    [sportsQuery.data, disciplinesBySport, preselection.sportId],
  );

  const catalogPending = disciplinesQuery.isPending || sportsQuery.isPending;
  const catalogUnavailable =
    disciplinesQuery.isError ||
    sportsQuery.isError ||
    (!catalogPending && sportOptions.length === 0);

  const params = useParams<{ seasonSlug?: string }>();
  const ownedSeasons = useOwnedSeasons();
  const activeSeason = useActiveSeason();

  /**
   * La temporada del slug de la URL manda sobre la "activa" global: creando desde la
   * vista de una temporada, la sesión pertenece a ESA temporada y no a otra que
   * estuviera activa de antes. Si no resuelve ninguna se devuelve `null` y corta
   * con un aviso: antes se caía a un GUID escrito a mano y la sesión aterrizaba en una
   * temporada fantasma. Mismo criterio que con el deporte — antes no crear nada que
   * crearlo colgando de una identidad inventada.
   */
  const currentSeasonId = useMemo(() => {
    if (params?.seasonSlug) {
      const resolved = resolveSeasonIdFromSlug(params.seasonSlug, ownedSeasons);
      if (resolved) return resolved;
    }
    return activeSeason?.id ?? null;
  }, [params?.seasonSlug, ownedSeasons, activeSeason?.id]);

  /**
   * Biblioteca de sesiones del modal: las sesiones prescriptivas del propio atleta
   * en esta temporada (GET /training-sessions, endpoint REAL).
   *
   * ANTES pegaba a `GET planning/library`, un contrato FRONTEND-FIRST que el backend
   * nunca ha implementado: sólo existía como handler MSW. En beta los mocks están
   * apagados (`/api/health` → `mockApi:false`), así que cada apertura del modal se
   * comía un 404 y pintaba "no se han podido cargar las sesiones… vuelve en unos
   * minutos" — un mensaje que prometía una recuperación que no podía llegar nunca,
   * porque no era un fallo transitorio sino una ruta inexistente.
   *
   * La query se deshabilita mientras no haya temporada resuelta: sin ella el listado
   * sería el de TODAS las temporadas del atleta, y esta biblioteca es la de esta.
   */
  const sessionsQuery = useSessionsQuery(
    { seasonId: currentSeasonId ?? undefined },
    { enabled: Boolean(currentSeasonId) },
  );

  const createActivityMutation = useCreateActivityMutation();
  const isSaving = createActivityMutation.isPending;
  // Guarda de reentrada: isPending deshabilita botones, pero un segundo click puede
  // colarse en el mismo tick antes del re-render (el bug del doble POST en beta).
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [step, setStep] = useState<ModalStep>('browse');
  // `null` = sesión de una disciplina que el editor no reconoce: se presenta neutra.
  const [type, setType] = useState<ActivityType | null>(null);
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? isoDate(new Date()));
  const [duration, setDuration] = useState<number | ''>(60);
  const [distance, setDistance] = useState<number | ''>('');
  const [zoneMinutes, setZoneMinutes] = useState<Record<string, number>>({});
  const [description, setDescription] = useState('');

  const [selectedTipo, setSelectedTipo] = useState<string>('deporte');
  /**
   * Selección del usuario, o `null` si aún no ha tocado el selector (manda entonces la
   * preselección). En creación se arranca VACÍO: antes la disciplina efectiva caía a
   * `disciplines[0]`, así que abrir el modal y crear sin mirar grababa la sesión con la
   * primera modalidad del catálogo —hoy "Acuatlón"— sin que el usuario eligiera nada.
   * Un clic de más es barato; una sesión grabada con el deporte equivocado, no.
   */
  const [sportSelection, setSportSelection] = useState<SportSelection | null>(null);

  const selection = sportSelection ?? preselection;
  const selectedSportId = selection.sportId;

  const modalityOptions = useMemo(
    () => (selectedSportId ? (disciplinesBySport.get(selectedSportId) ?? []) : []),
    [disciplinesBySport, selectedSportId],
  );

  // La modalidad efectiva se busca SOLO entre las del deporte visible: por construcción
  // nunca puede quedar seleccionada una que no le pertenece (el dato incoherente que se
  // acabaría grabando). Cambiar de deporte la limpia, además, en el handler.
  const selectedDiscipline: SportDiscipline | null =
    modalityOptions.find((d: SportDiscipline) => d.id === selection.disciplineId) ?? null;
  const selectedDisciplineId = selectedDiscipline?.id ?? null;
  const athleteZones = useMemo(
    () =>
      athleteProfileQuery.data?.disciplines.find(
        (discipline) => discipline.disciplineId === selectedDisciplineId,
      )?.zones ?? [],
    [athleteProfileQuery.data, selectedDisciplineId],
  );
  // Vocabulario del editor derivado del `code` real (filtro de biblioteca). `null` = el
  // editor no reconoce esta disciplina; se presenta neutra en vez de fingir que es otra.
  const selectedSport: ActivityType | null = selectedDiscipline
    ? (disciplineActivityType(selectedDiscipline.code) ?? null)
    : null;

  const handleSelectSport = (sportId: string) => {
    // Re-clicar el deporte ya elegido no puede tirar la modalidad seleccionada.
    if (sportId === selectedSportId) return;
    // Cambiar de deporte LIMPIA la modalidad: si no, quedaría seleccionada una que no
    // pertenece al deporte visible.
    setSportSelection({ sportId, disciplineId: null });
    setZoneMinutes({});
  };

  const handleSelectDiscipline = (disciplineId: string) => {
    setSportSelection({ sportId: selectedSportId, disciplineId });
    setZoneMinutes({});
  };

  useEffect(() => {
    if (open) {
      setStep(initialActivity ? 'form' : 'browse');
      setType(initialActivity?.type ?? null);
      setTitle(initialActivity?.label ?? '');
      setDate(initialDate ?? isoDate(new Date()));
      setDuration(60);
      setDistance('');
      setZoneMinutes({});
      setDescription('');
      setSelectedTipo('deporte');
      setSportSelection(null);
      setSubmitError(null);
    }
  }, [open, initialDate, initialActivity]);

  const filteredLibraryItems = useMemo(() => {
    const rows = (sessionsQuery.data ?? [])
      // `skipped` no es material reutilizable (ver SESSION_STATE_GROUP).
      .filter((session) => SESSION_STATE_GROUP[session.status] !== null)
      .map(toLibraryRow);

    return rows.filter((item) => {
      if (selectedTipo === 'deporte') {
        // Disciplina que el editor no reconoce: no hay nada que filtrar por ella. Se
        // muestra la biblioteca vacía en vez de colar las sesiones de running como si
        // fueran de este deporte.
        if (selectedSport === null) return false;
        const itemSport = item.sport;
        if (selectedSport === 'running') return itemSport === 'running' || itemSport === 'trail';
        if (selectedSport === 'cycling-road' || selectedSport === 'cycling')
          return itemSport === 'cycling-road' || itemSport === 'cycling';
        return itemSport === selectedSport;
      }
      return item.sport === selectedTipo;
    });
  }, [sessionsQuery.data, selectedTipo, selectedSport]);

  /**
   * Flujo real de creación (CA-ALTA-008): un único POST /activities con el snapshot
   * prescriptivo dentro de `sessionPlan` (disciplina REAL del catálogo, hueco del día,
   * duración, distancia, zona y notas). La mutación invalida las queries de planning,
   * así que el evento aparece sin recargar, y se cierra el modal.
   * Cualquier fallo se muestra en el banner del modal, nunca solo en consola.
   */
  const runCreateFlow = async (input: {
    title: string;
    durationMin: number;
    description?: string;
    distanceKm?: number;
    zones?: Array<{ zone: string; minutes: number }>;
    /** Sesión prescriptiva de la biblioteca de la que nace la actividad. */
    sessionId?: string;
  }) => {
    if (submittingRef.current || isSaving) return;
    if (selectedTipo !== 'deporte') {
      // El alta real exige una disciplina del catálogo (sportDisciplineId uuid);
      // salud/nutrición aún no tienen catálogo propio en backend.
      setSubmitError(
        'Las sesiones de salud y nutrición aún no se pueden programar en el calendario real. Elige un deporte del catálogo.',
      );
      return;
    }
    if (catalogUnavailable) {
      setSubmitError(
        'El catálogo de deportes no está disponible ahora mismo: no se puede crear la sesión. Vuelve a intentarlo en unos minutos.',
      );
      return;
    }
    if (!selectedDiscipline) {
      // Sin preselección por defecto, llegar aquí sin modalidad es un estado normal:
      // se dice qué falta en vez de crear la sesión con un deporte que nadie eligió.
      setSubmitError('Elige el deporte y la modalidad antes de crear la sesión.');
      return;
    }
    if (!currentSeasonId) {
      setSubmitError('No hay temporada activa: crea una temporada antes de programar sesiones.');
      return;
    }

    submittingRef.current = true;
    setSubmitError(null);
    try {
      await createActivityMutation.mutateAsync({
        startAtUtc: `${date}T${START_HOUR_UTC}:00Z`,
        seasonId: currentSeasonId,
        // Elegir una sesión de la biblioteca ENLAZA la actividad con ella: el backend
        // valida la pertenencia y guarda su snapshot. Antes solo se copiaban título y
        // duración, así que la actividad nacía huérfana y nada la relacionaba con la
        // sesión de la que salió.
        ...(input.sessionId ? { sessionId: input.sessionId } : {}),
        sessionPlan: {
          // El uuid REAL de la modalidad elegida. Nunca un GUID escrito aquí ni el de
          // otra disciplina: es el dato que se persiste.
          sportDisciplineId: selectedDiscipline.id,
          name: input.title,
          type: 'training',
          durationMinutes: input.durationMin,
          intensity: 'moderate',
          description: input.description?.trim() ?? '',
          category: 'sport',
          distanceKm: input.distanceKm ?? null,
          zones:
            input.zones?.map((zone) => ({
              ...zone,
              distanceKm: null,
            })) ?? [],
        },
      });

      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message ? err.message : 'No se pudo crear la sesión.',
      );
    } finally {
      submittingRef.current = false;
    }
  };

  const handlePickLibraryDirect = (item: LibraryRow) => {
    void runCreateFlow({
      title: item.name.trim(),
      durationMin: item.durationMin && item.durationMin > 0 ? item.durationMin : 60,
      description: item.description,
      sessionId: item.id,
    });
  };

  const handleCreateBlank = () => {
    // `mapsTo` puede ser null y se queda null: `type` es `ActivityType | null` justamente
    // para que una sesión sin deporte reconocido se pinte neutra. Defaultear aquí a
    // 'running' es lo que disfrazaba de corredor a todo el que no eligiera deporte.
    const mapsTo = selectedTipo === 'deporte' ? selectedSport : (selectedTipo as ActivityType);
    setType(mapsTo);
    setTitle('');
    setDuration(60);
    setDistance('');
    setZoneMinutes({});
    setDescription('');
    setStep('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    void runCreateFlow({
      title: title.trim(),
      durationMin: typeof duration === 'number' && duration > 0 ? duration : 60,
      description,
      distanceKm: typeof distance === 'number' ? distance : undefined,
      zones: athleteZones
        .filter((athleteZone) => athleteZone.zoneId in zoneMinutes)
        .map((athleteZone) => ({
          zone: athleteIntensityZoneCode(athleteZone),
          minutes: zoneMinutes[athleteZone.zoneId] ?? 0,
        })),
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[#1A1C1D]/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0 duration-200" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] w-[480px] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[20px] border border-[#E2E2E7] bg-white shadow-[0_20px_40px_rgba(0,0,0,0.16)] outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:slide-in-from-top-3 duration-200 ease-out"
          data-component-id="CMP-R011.C001-CAL-NewSessionModal"
        >
          {/* Header 1:1 Figma (480px ancho, border-b #E2E2E7) */}
          <header className="flex items-center justify-between border-b border-[#E2E2E7] px-6 py-4 shrink-0">
            <div className="flex items-center gap-3">
              {step === 'form' && (
                <button
                  type="button"
                  onClick={() => setStep('browse')}
                  aria-label="Volver"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#707582] transition hover:bg-[#F3F3F5] hover:text-[#1A1C1D]"
                >
                  <ArrowLeft size={16} strokeWidth={2} />
                </button>
              )}
              <div>
                <Dialog.Title className="font-[family-name:var(--font-display)] text-xl font-bold leading-tight tracking-tight text-[#1A1C1D]">
                  {step === 'browse' ? 'Nueva sesión' : 'Configurar sesión'}
                </Dialog.Title>
                <Dialog.Description className="mt-0.5 text-xs font-normal text-[#707582]">
                  {step === 'browse'
                    ? formatHeaderDate(date)
                    : `${type ? getActivityMeta(type).label : 'Sesión'} · Ajusta los detalles.`}
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Cerrar"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F6F6F8] text-[#707582] transition hover:bg-[#E2E2E7] hover:text-[#1A1C1D]"
              >
                <X size={14} strokeWidth={2.5} />
              </button>
            </Dialog.Close>
          </header>

          {submitError && (
            <p
              role="alert"
              className="mx-6 mt-3 shrink-0 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600"
            >
              {submitError}
            </p>
          )}

          {step === 'browse' ? (
            <BrowseStep
              selectedTipo={selectedTipo}
              setSelectedTipo={setSelectedTipo}
              selectedSportId={selectedSportId}
              onSelectSport={handleSelectSport}
              selectedDisciplineId={selectedDisciplineId}
              onSelectDiscipline={handleSelectDiscipline}
              sportOptions={sportOptions}
              modalityOptions={modalityOptions}
              catalogLoading={catalogPending}
              catalogUnavailable={catalogUnavailable}
              libraryItems={filteredLibraryItems}
              libraryLoading={sessionsQuery.isPending && sessionsQuery.fetchStatus !== 'idle'}
              libraryError={sessionsQuery.isError}
              onPickLibrary={handlePickLibraryDirect}
              onCancel={onClose}
              onCreateBlank={handleCreateBlank}
              isSaving={isSaving}
            />
          ) : (
            <FormStep
              type={type}
              title={title}
              setTitle={setTitle}
              date={date}
              setDate={setDate}
              duration={duration}
              setDuration={setDuration}
              distance={distance}
              setDistance={setDistance}
              availableZones={athleteZones}
              zoneMinutes={zoneMinutes}
              setZoneMinutes={setZoneMinutes}
              zonesPending={athleteProfileQuery.isPending}
              description={description}
              setDescription={setDescription}
              onSubmit={handleSubmit}
              onClose={onClose}
              isSaving={isSaving}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function BrowseStep({
  selectedTipo,
  setSelectedTipo,
  selectedSportId,
  onSelectSport,
  selectedDisciplineId,
  onSelectDiscipline,
  sportOptions,
  modalityOptions,
  catalogLoading,
  catalogUnavailable,
  libraryItems,
  libraryLoading,
  libraryError,
  onPickLibrary,
  onCancel,
  onCreateBlank,
  isSaving,
}: {
  selectedTipo: string;
  setSelectedTipo: (t: string) => void;
  /** Deporte padre elegido (uuid del catálogo), null mientras no se elige ninguno. */
  selectedSportId: string | null;
  onSelectSport: (sportId: string) => void;
  /** Modalidad del catálogo real seleccionada (uuid), null mientras no se elige. */
  selectedDisciplineId: string | null;
  onSelectDiscipline: (disciplineId: string) => void;
  sportOptions: SportOption[];
  /** Modalidades del deporte elegido. Vacío mientras no hay deporte. */
  modalityOptions: SportDiscipline[];
  catalogLoading: boolean;
  catalogUnavailable: boolean;
  libraryItems: LibraryRow[];
  libraryLoading: boolean;
  libraryError: boolean;
  onPickLibrary: (item: LibraryRow) => void;
  onCancel: () => void;
  onCreateBlank: () => void;
  isSaving?: boolean;
}) {
  const [filterState, setFilterState] = useState<LibraryFilterState>('planificada');

  // Las cápsulas FILTRAN. Hasta ahora sólo repintaban las filas: la lista era la misma
  // en las tres, así que "Realizada" enseñaba borradores. Con el estado real de la
  // sesión en la mano, cada cápsula enseña lo que promete.
  const visibleLibraryItems = useMemo(
    () => libraryItems.filter((item) => SESSION_STATE_GROUP[item.status] === filterState),
    [libraryItems, filterState],
  );

  const selectedSport = sportOptions.find((s) => s.id === selectedSportId) ?? null;
  const selectedModality = modalityOptions.find((m) => m.id === selectedDisciplineId) ?? null;
  // Sin modalidad no hay `sportDisciplineId` que enviar: CREAR se queda apagado en vez
  // de abrir el formulario para fallar al final.
  const missingModality = selectedTipo === 'deporte' && !selectedModality;
  const blocked = Boolean(isSaving) || catalogUnavailable || missingModality;
  const sportTheme = sportStateTheme(selectedSport?.color ?? NEUTRAL_SPORT_COLOR);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pb-6 pt-4">
        {/* SECCIÓN 1: TIPO (5 opciones circulares 50x50) */}
        <section>
          <span className="mb-2.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-[#707582]">
            TIPO
          </span>
          <div className="flex items-center justify-between">
            {TIPOS.map((t) => {
              const isSelected = selectedTipo === t.id;
              const IconComp = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTipo(t.id)}
                  disabled={isSaving}
                  className="flex flex-col items-center gap-1.5 focus:outline-none group shrink-0"
                >
                  <div
                    className={cn(
                      'w-12 h-12 rounded-full flex items-center justify-center transition-all',
                      isSelected
                        ? 'bg-[#F8FFD6] border-2 border-[#CCFF00]'
                        : 'bg-[#F3F3F5] hover:bg-[#E2E2E7]',
                    )}
                  >
                    <IconComp size={20} className="text-[#1A1C1D]" strokeWidth={2} />
                  </div>
                  <span
                    className={cn(
                      'text-xs transition-colors',
                      isSelected ? 'font-bold text-[#1A1C1D]' : 'font-medium text-[#707582]',
                    )}
                  >
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* SECCIÓN 2: DEPORTE → MODALIDAD (cascada sobre el catálogo real) */}
        {selectedTipo === 'deporte' && (
          <section>
            <span className="mb-2.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-[#707582]">
              DEPORTE
            </span>
            {catalogUnavailable && (
              <p
                role="alert"
                className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-xs font-semibold text-red-600"
              >
                {CATALOG_UNAVAILABLE_MESSAGE}
              </p>
            )}
            {!catalogUnavailable && catalogLoading && (
              <p className="text-xs font-semibold text-[#707582]">
                Cargando deportes del catálogo…
              </p>
            )}
            <div className="grid grid-cols-4 gap-2">
              {sportOptions.map((sport) => {
                const isSelected = selectedSportId === sport.id;
                return (
                  <button
                    key={sport.id}
                    type="button"
                    onClick={() => onSelectSport(sport.id)}
                    disabled={isSaving}
                    aria-pressed={isSelected}
                    className={cn(
                      'flex h-[44px] items-center gap-2.5 rounded-[12px] border-2 px-2.5 transition-colors duration-150 ease-out outline-none text-left',
                      isSelected
                        ? 'bg-[#F8FFD6] border-[#CCFF00]'
                        : 'bg-white border-[#E2E2E7] hover:bg-[#F3F3F5]',
                    )}
                  >
                    <span
                      className="flex size-7 shrink-0 items-center justify-center rounded-[8px] font-bold text-white shadow-xs"
                      // El color del CATÁLOGO tiñe la pastilla y viaja además en
                      // `color`, que es de donde lo toma cualquier vector anidado por
                      // `currentColor`. Sin colorHex válido, NEUTRAL_SPORT_COLOR.
                      style={{
                        backgroundColor: sport.color,
                        color: sport.color,
                      }}
                    >
                      <SportTileGlyph glyph={sport.glyph} size={16} className="text-white" />
                    </span>
                    <span className="text-xs font-bold text-[#1A1C1D] truncate">{sport.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedSport && (
              // `key` por deporte: al cambiar de deporte el picker se remonta y el
              // buscador vuelve a empezar en blanco (un filtro heredado del deporte
              // anterior escondería modalidades del nuevo sin que se note).
              <ModalityPicker
                key={selectedSport.id}
                sport={selectedSport}
                modalities={modalityOptions}
                selectedDisciplineId={selectedDisciplineId}
                onSelectDiscipline={onSelectDiscipline}
                disabled={isSaving}
              />
            )}
          </section>
        )}

        {/* SECCIÓN 3: CONTENEDOR TARJETA BIBLIOTECA FIGMA AMPLIADA (Node 18652:19666) */}
        <section className="flex flex-col rounded-[16px] border border-[#E2E2E7] bg-[#FAFAFC] p-4 flex-1">
          <div className="mb-3 flex items-center gap-2">
            <Layers size={18} className="text-[#1A1C1D]" />
            <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-[#1A1C1D]">
              Biblioteca Sesiones{' '}
              {selectedTipo === 'deporte'
                ? (selectedModality?.name ?? selectedSport?.label ?? '')
                : TIPOS.find((t) => t.id === selectedTipo)?.label}
            </h3>
          </div>

          {/* Cápsulas de Filtro Centradas (Planificada #CCFF00 / Programada / Realizada) */}
          <div className="mb-3 flex items-center justify-center gap-2.5 w-full">
            {[
              { id: 'planificada', label: 'Planificada' },
              { id: 'programada', label: 'Programada' },
              { id: 'realizada', label: 'Realizada' },
            ].map((chip) => (
              <button
                key={chip.id}
                type="button"
                onClick={() => setFilterState(chip.id as Parameters<typeof setFilterState>[0])}
                className={cn(
                  'h-[30px] rounded-full px-4 text-xs font-bold transition-all',
                  filterState === chip.id
                    ? 'bg-[#CCFF00] text-[#1A1C1D] shadow-xs'
                    : 'bg-white text-[#707582] border border-[#E2E2E7] hover:bg-[#F3F3F5]',
                )}
              >
                {chip.label}
              </button>
            ))}
          </div>

          {/* Lista de Filas de Biblioteca Ampliada (max-h-[250px] para mayor visibilidad) */}
          <div className="flex flex-col gap-2.5 max-h-[250px] overflow-y-auto pr-1">
            <LibrarySection
              items={visibleLibraryItems}
              loading={libraryLoading}
              error={libraryError}
              scopeLabel={
                selectedTipo === 'deporte'
                  ? (selectedModality?.name ?? null)
                  : (TIPOS.find((t) => t.id === selectedTipo)?.label ?? null)
              }
              awaitingModality={missingModality}
              filterState={filterState}
              sportTheme={sportTheme}
              isSaving={blocked}
              onPickLibrary={onPickLibrary}
            />
          </div>
        </section>
      </div>

      {/* FOOTER 1:1 FIGMA (Línea #E2E2E7, Cancelar white 42px rx=21, + CREAR #CCFF00 42px rx=21) */}
      <footer className="flex items-center justify-end gap-3 border-t border-[#E2E2E7] bg-white px-6 py-3.5 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          className="h-[42px] rounded-full border border-[#E2E2E7] bg-white px-6 text-xs font-bold text-[#1A1C1D] transition-all hover:bg-[#F3F3F5]"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onCreateBlank}
          disabled={blocked}
          className="flex h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] px-6 text-xs font-black text-[#1A1C1D] shadow-xs transition-all hover:bg-[#b8e600] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus size={16} strokeWidth={3} />
          CREAR
        </button>
      </footer>
    </div>
  );
}

/**
 * Segundo escalón de la cascada: las MODALIDADES del deporte elegido.
 *
 * Todas comparten la identidad visual del deporte padre (un punto de su color), que es
 * de donde salen el pictograma y el `colorHex` — la modalidad no tiene identidad propia
 * en el catálogo y no se le inventa ninguna.
 */
function ModalityPicker({
  sport,
  modalities,
  selectedDisciplineId,
  onSelectDiscipline,
  disabled,
}: {
  sport: SportOption;
  modalities: SportDiscipline[];
  selectedDisciplineId: string | null;
  onSelectDiscipline: (disciplineId: string) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState('');
  const showSearch = modalities.length > MODALITY_SEARCH_THRESHOLD;
  // Mismo normalizador que usa el catálogo para sus `code`: buscar "traves" encuentra
  // "Campo a través" sin que el usuario tenga que acertar con los acentos.
  const normalizedQuery = normalizeSportCode(query);
  const visible =
    showSearch && normalizedQuery
      ? modalities.filter((m) => normalizeSportCode(m.name).includes(normalizedQuery))
      : modalities;

  return (
    <div className="mt-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#707582]">
          MODALIDAD DE {sport.label}
        </span>
        {showSearch && (
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={disabled}
            placeholder="Buscar modalidad…"
            aria-label="Buscar modalidad"
            className="h-8 w-full min-w-0 rounded-[10px] border border-[#E2E2E7] bg-white px-2.5 text-xs font-semibold text-[#1A1C1D] placeholder-[#707582] outline-none transition focus:border-[#CCFF00] sm:w-2/5"
          />
        )}
      </div>

      {visible.length === 0 ? (
        <p className="flex min-h-[56px] items-center justify-center rounded-[12px] border border-dashed border-[#E2E2E7] bg-white p-3 text-center text-xs text-[#707582]">
          Ninguna modalidad de {sport.label} coincide con «{query.trim()}».
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-2">
          {visible.map((modality) => {
            const isSelected = selectedDisciplineId === modality.id;
            return (
              <button
                key={modality.id}
                type="button"
                onClick={() => onSelectDiscipline(modality.id)}
                disabled={disabled}
                aria-pressed={isSelected}
                className={cn(
                  'flex h-[38px] items-center gap-2 overflow-hidden rounded-[12px] border-2 px-2.5 text-left transition-colors duration-150 ease-out outline-none disabled:opacity-50 disabled:cursor-not-allowed',
                  isSelected
                    ? 'bg-[#F8FFD6] border-[#CCFF00]'
                    : 'bg-white border-[#E2E2E7] hover:bg-[#F3F3F5]',
                )}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: sport.color }}
                  aria-hidden
                />
                <span className="truncate text-xs font-semibold text-[#1A1C1D]">
                  {modality.name}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/**
 * Biblioteca de sesiones del modal, con sus CUATRO estados dibujados.
 *
 * Antes sólo existían "hay sesiones" y "no hay": sin modalidad, cargando y fallo se
 * veían igual que un catálogo vacío, así que un hueco sin explicación podía ser tanto
 * una petición en vuelo como un 500. Es la misma regla del CLAUDE.md ("un 500 no tumba
 * la pantalla; los errores son estados, no excepciones") un escalón más abajo: el vacío
 * y el fallo se dibujan, no se dejan en blanco. Mostrar "no hay sesiones" mientras la
 * petición está en vuelo es el error concreto que el orden de estos `if` impide.
 */
function LibrarySection({
  items,
  loading,
  error,
  scopeLabel,
  awaitingModality,
  filterState,
  sportTheme,
  isSaving,
  onPickLibrary,
}: {
  items: LibraryRow[];
  loading: boolean;
  error: boolean;
  /** Qué se está mirando (modalidad o tipo), para que el vacío diga de QUÉ está vacío. */
  scopeLabel: string | null;
  awaitingModality: boolean;
  filterState: LibraryFilterState;
  sportTheme: SportStateTheme;
  isSaving?: boolean;
  onPickLibrary: (item: LibraryRow) => void;
}) {
  if (awaitingModality) {
    return <LibraryHint>Elige un deporte y su modalidad para ver sus sesiones.</LibraryHint>;
  }

  if (loading) {
    return (
      <div role="status" className="flex flex-col gap-2.5">
        <span className="sr-only">Cargando sesiones de la biblioteca…</span>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-[52px] animate-pulse rounded-[14px] border border-[#E2E2E7] bg-[#F3F3F5]"
            aria-hidden
          />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <LibraryHint tone="danger">
        No se han podido cargar las sesiones de la biblioteca. Vuelve a abrir el modal en unos
        minutos.
      </LibraryHint>
    );
  }

  if (items.length === 0) {
    // El vacío dice de qué está vacío Y bajo qué cápsula: con el filtro de estado
    // activo, "no hay sesiones" a secas haría pensar que no existe ninguna cuando
    // puede haberlas de sobra en otra cápsula.
    const scope = scopeLabel ? `${scopeLabel} no tiene` : 'No hay';
    return (
      <LibraryHint>{`${scope} sesiones en estado «${filterState}» en la biblioteca.`}</LibraryHint>
    );
  }

  return (
    <>
      {items.map((item) => (
        <LibraryItemRow
          key={item.id}
          item={item}
          filterState={filterState}
          sportTheme={sportTheme}
          isSaving={isSaving}
          onPickLibrary={onPickLibrary}
        />
      ))}
    </>
  );
}

/** Caja de estado de la biblioteca. `danger` distingue el fallo del vacío de un vistazo. */
function LibraryHint({
  children,
  tone = 'muted',
}: {
  children: React.ReactNode;
  tone?: 'muted' | 'danger';
}) {
  return (
    <p
      role="status"
      className={cn(
        'flex min-h-[90px] items-center justify-center rounded-[12px] border border-dashed p-4 text-center text-xs',
        tone === 'danger'
          ? 'border-red-500/30 bg-red-500/5 font-semibold text-red-600'
          : 'border-[#E2E2E7] bg-white text-[#707582]',
      )}
    >
      {children}
    </p>
  );
}

function LibraryItemRow({
  item,
  filterState,
  sportTheme,
  isSaving,
  onPickLibrary,
}: {
  item: LibraryRow;
  filterState: LibraryFilterState;
  sportTheme: SportStateTheme;
  isSaving?: boolean;
  onPickLibrary: (item: LibraryRow) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [isSelected, setIsSelected] = useState(false);

  const isActive = isHovered || isSelected;
  const isProgramada = filterState === 'programada';
  const isRealizada = filterState === 'realizada';
  const isPlanificada = filterState === 'planificada';

  const rowBg = isActive
    ? isProgramada
      ? sportTheme.mainColor
      : isRealizada
        ? '#F3F3F5'
        : sportTheme.softBg
    : '#FFFFFF';

  const rowBorder = isActive ? (isProgramada ? 'transparent' : sportTheme.mainColor) : '#E2E2E7';

  const borderStyleClass = isActive && isPlanificada ? 'border-dashed' : 'border-solid';

  const textColor = isActive
    ? isProgramada
      ? '#FFFFFF'
      : isRealizada
        ? '#1A1C1D'
        : sportTheme.mainColor
    : '#1A1C1D';

  const subtextColor = isActive
    ? isProgramada
      ? 'rgba(255, 255, 255, 0.85)'
      : isRealizada
        ? '#707582'
        : sportTheme.mainColor
    : '#707582';

  const iconBg = isActive
    ? isProgramada
      ? 'rgba(255, 255, 255, 0.2)'
      : isRealizada
        ? '#FFFFFF'
        : 'rgba(255, 255, 255, 0.9)'
    : '#F3F3F5';

  const iconColor = isActive
    ? isProgramada
      ? '#FFFFFF'
      : isRealizada
        ? '#1A1C1D'
        : sportTheme.mainColor
    : '#1A1C1D';

  const btnBg = isActive
    ? isProgramada
      ? 'rgba(255, 255, 255, 0.3)'
      : isRealizada
        ? '#E2E2E7'
        : sportTheme.mainColor
    : '#F3F3F5';

  const btnColor = isActive ? (isProgramada || isPlanificada ? '#FFFFFF' : '#1A1C1D') : '#1A1C1D';

  return (
    <div
      onClick={() => {
        setIsSelected(true);
        onPickLibrary(item);
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        backgroundColor: rowBg,
        borderColor: rowBorder,
      }}
      className={cn(
        'group flex h-[52px] items-center gap-3 rounded-[14px] px-3.5 border-2 shadow-xs transition-colors duration-150 ease-out cursor-pointer select-none',
        borderStyleClass,
      )}
    >
      {/* Grip 6 dots SVG */}
      <span
        className="flex flex-col gap-0.5 cursor-grab transition-colors duration-150"
        style={{
          color: isActive
            ? isProgramada
              ? 'rgba(255, 255, 255, 0.7)'
              : isRealizada
                ? '#707582'
                : sportTheme.mainColor
            : '#707582',
        }}
      >
        <div className="flex gap-0.5">
          <span className="w-1 h-1 rounded-full bg-current" />
          <span className="w-1 h-1 rounded-full bg-current" />
        </div>
        <div className="flex gap-0.5">
          <span className="w-1 h-1 rounded-full bg-current" />
          <span className="w-1 h-1 rounded-full bg-current" />
        </div>
        <div className="flex gap-0.5">
          <span className="w-1 h-1 rounded-full bg-current" />
          <span className="w-1 h-1 rounded-full bg-current" />
        </div>
      </span>

      {/* Pictograma de la pieza. Sin glyph reconocido → genérico, nunca el de otro deporte. */}
      <div
        className="flex size-7 shrink-0 items-center justify-center rounded-[8px] transition-colors duration-150"
        style={{
          backgroundColor: iconBg,
          color: iconColor,
        }}
      >
        <SportTileGlyph glyph={sportGlyphForCode(item.sport)} size={15} />
      </div>

      {/* Título y metadatos */}
      <div className="flex min-w-0 flex-1 flex-col justify-center">
        <span
          className="truncate text-xs font-bold leading-tight transition-colors duration-150"
          style={{ color: textColor }}
        >
          {item.name}
        </span>
        <span
          className="truncate text-3xs font-semibold leading-tight mt-0.5 transition-colors duration-150"
          style={{
            color: subtextColor,
            opacity: isActive && isPlanificada ? 0.85 : 1,
          }}
        >
          {item.durationMin ? `${item.durationMin} min` : ''}{' '}
          {item.description ? `· ${item.description}` : ''}
        </span>
      </div>

      {/* Botón de añadir (+) — Aparece suavemente solo en hover sin ningun salto de escala */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsSelected(true);
          onPickLibrary(item);
        }}
        disabled={isSaving}
        aria-label={`Añadir ${item.name}`}
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full transition-opacity duration-150 ease-out',
          isActive ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        )}
        style={{
          backgroundColor: btnBg,
          color: btnColor,
        }}
      >
        <Plus size={15} strokeWidth={2.5} />
      </button>
    </div>
  );
}

function FormStep({
  type,
  title,
  setTitle,
  date,
  setDate,
  duration,
  setDuration,
  distance,
  setDistance,
  availableZones,
  zoneMinutes,
  setZoneMinutes,
  zonesPending,
  description,
  setDescription,
  onSubmit,
  onClose,
  isSaving,
}: {
  /** `null` = disciplina que el editor no reconoce: se rotula neutra, nunca "Running". */
  type: ActivityType | null;
  title: string;
  setTitle: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  duration: number | '';
  setDuration: (v: number | '') => void;
  distance: number | '';
  setDistance: (v: number | '') => void;
  availableZones: AthleteIntensityZone[];
  zoneMinutes: Record<string, number>;
  setZoneMinutes: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  zonesPending: boolean;
  description: string;
  setDescription: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  isSaving?: boolean;
}) {
  // Sin tipo reconocido el formulario se rotula NEUTRO. Antes esto era imposible: toda
  // disciplina desconocida entraba aquí como running y el formulario se abría
  // rotulado "Running".
  const meta = type ? getActivityMeta(type) : null;
  const toggleZone = (zoneId: string) => {
    setZoneMinutes((current) => {
      if (zoneId in current) {
        const next = { ...current };
        delete next[zoneId];
        return next;
      }

      const selectedZoneIds = [...Object.keys(current), zoneId];
      const totalMinutes = typeof duration === 'number' ? duration : 0;
      const baseMinutes = Math.floor(totalMinutes / selectedZoneIds.length);
      const remainder = totalMinutes - baseMinutes * selectedZoneIds.length;

      return Object.fromEntries(
        selectedZoneIds.map((selectedZoneId, index) => [
          selectedZoneId,
          baseMinutes + (index < remainder ? 1 : 0),
        ]),
      );
    });
  };

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 pb-6 pt-4">
        <div>
          <label className="mb-1.5 block text-2xs font-bold uppercase tracking-wider text-[#707582]">
            Título de la sesión *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`Ej. ${meta ? meta.label : 'Sesión'} Z2 continuo`}
            required
            autoFocus
            className="w-full rounded-[14px] border border-[#E2E2E7] bg-white px-4 py-2.5 text-sm font-semibold text-[#1A1C1D] placeholder-[#707582] outline-none focus:border-[#CCFF00]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-2xs font-bold uppercase tracking-wider text-[#707582]">
              Fecha
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full rounded-[14px] border border-[#E2E2E7] bg-white px-4 py-2 text-xs font-semibold text-[#1A1C1D] outline-none focus:border-[#CCFF00]"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-2xs font-bold uppercase tracking-wider text-[#707582]">
              Duración (min)
            </label>
            <input
              type="number"
              min={1}
              value={duration}
              onChange={(e) => setDuration(e.target.value ? Number(e.target.value) : '')}
              placeholder="60"
              className="w-full rounded-[14px] border border-[#E2E2E7] bg-white px-4 py-2 text-xs font-semibold text-[#1A1C1D] outline-none focus:border-[#CCFF00]"
            />
          </div>

          {/* Distancia: el snapshot prescriptivo lleva `distanceKm`; sin este campo el
              dato viajaba siempre nulo por no tener dónde escribirlo. */}
          <div>
            <label className="mb-1.5 block text-2xs font-bold uppercase tracking-wider text-[#707582]">
              Distancia (km)
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              value={distance}
              onChange={(e) => setDistance(e.target.value ? Number(e.target.value) : '')}
              placeholder="0"
              className="w-full rounded-[14px] border border-[#E2E2E7] bg-white px-4 py-2 text-xs font-semibold text-[#1A1C1D] outline-none focus:border-[#CCFF00]"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-2xs font-bold uppercase tracking-wider text-[#707582]">
            Zonas de intensidad
          </label>
          {zonesPending ? (
            <p className="text-xs text-[#707582]">Cargando zonas propias…</p>
          ) : availableZones.length === 0 ? (
            <p className="rounded-[12px] border border-dashed border-[#E2E2E7] bg-white p-3 text-xs text-[#707582]">
              Esta disciplina no tiene zonas propias. Añádela y configúrala en Perfil → Deporte.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                {availableZones.map((athleteZone) => {
                  const code = athleteIntensityZoneCode(athleteZone);
                  const selected = athleteZone.zoneId in zoneMinutes;
                  return (
                    <button
                      key={athleteZone.zoneId}
                      type="button"
                      title={athleteZone.label}
                      onClick={() => toggleZone(athleteZone.zoneId)}
                      aria-pressed={selected}
                      className={cn(
                        'min-w-12 rounded-[12px] border px-3 py-2 text-xs font-extrabold transition-all',
                        selected
                          ? 'border-2 border-[#CCFF00] bg-[#F8FFD6] text-[#1A1C1D]'
                          : 'border-[#E2E2E7] bg-white text-[#707582] hover:bg-[#F3F3F5]',
                      )}
                    >
                      {code}
                    </button>
                  );
                })}
              </div>
              {Object.keys(zoneMinutes).length > 0 && (
                <div className="mt-2 grid gap-2">
                  {availableZones
                    .filter((athleteZone) => athleteZone.zoneId in zoneMinutes)
                    .map((athleteZone) => (
                      <label
                        key={athleteZone.zoneId}
                        className="flex items-center justify-between gap-3 text-xs text-[#707582]"
                      >
                        <span>
                          {athleteIntensityZoneCode(athleteZone)} · {athleteZone.label}
                        </span>
                        <span className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            value={zoneMinutes[athleteZone.zoneId] ?? 0}
                            onChange={(event) =>
                              setZoneMinutes((current) => ({
                                ...current,
                                [athleteZone.zoneId]: Number(event.target.value),
                              }))
                            }
                            aria-label={`Minutos en ${athleteZone.label}`}
                            className="w-20 rounded-[10px] border border-[#E2E2E7] bg-white px-2 py-1.5 text-right text-xs font-semibold text-[#1A1C1D] outline-none focus:border-[#CCFF00]"
                          />
                          min
                        </span>
                      </label>
                    ))}
                </div>
              )}
            </>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-2xs font-bold uppercase tracking-wider text-[#707582]">
            Notas / Estructura
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Descripción, intervalos, condiciones…"
            className="w-full rounded-[14px] border border-[#E2E2E7] bg-white p-3 text-xs font-medium text-[#1A1C1D] outline-none focus:border-[#CCFF00]"
          />
        </div>
      </div>

      <footer className="flex items-center justify-end gap-3 border-t border-[#E2E2E7] bg-white px-6 py-3.5 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="h-[42px] rounded-full border border-[#E2E2E7] bg-white px-6 text-xs font-bold text-[#1A1C1D] transition-all hover:bg-[#F3F3F5]"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSaving || !title.trim()}
          className="flex h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] px-6 text-xs font-black text-[#1A1C1D] shadow-xs transition-all hover:bg-[#b8e600] disabled:opacity-50"
        >
          <Plus size={16} strokeWidth={3} />
          Crear sesión
        </button>
      </footer>
    </form>
  );
}
