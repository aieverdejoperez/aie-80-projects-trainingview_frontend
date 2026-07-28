'use client';
// R011 Calendar — modal de creación rápida (Radix Dialog: focus-trap + Escape automáticos).
// Estructura: 1) Header título · 2) DEPORTE → MODALIDAD (catálogo real, en cascada) ·
// 3) SALUD · TESTS · SUPLEMENTACIÓN (6 píldoras con bullet) · 4) BIBLIOTECA PERSONAL
// con tabs · 5) Footer CTA. Tras click en deporte/salud/biblioteca → step form.
//
// FLUJO REAL (spec R12-alta-actividad, CA-ALTA-008): al CREAR se encadenan
//   1) POST /training-sessions (sesión prescriptiva R11: título de la pieza + fecha)
//   2) POST /activities (disciplina real + startAtUtc + duración + sessionId snapshot)
//   3) invalidación de ['planning','calendar'] (la hace useCreateActivityMutation)
// El selector se alimenta de GET /sports-catalog/{sports,disciplines} y mapea por
// `code` (nunca GUID local). Ese catálogo es dato de referencia transversal y vive en
// `@/shared/sports-catalog`, no en planning: B1 impedía que otras features lo usaran
// desde donde estaba. Error del backend → banner visible; doble-submit
// bloqueado (isPending + guarda de reentrada). Este cableado entre features
// (activities + sessions + seasons) vive aquí en components/ a propósito (B1).
//
// SELECTOR EN CASCADA (2026-07-28). Antes el campo rotulado "Deporte" listaba las 41
// MODALIDADES del catálogo, planas y sin agrupar: "Acuatlón, Asfalto, Body Pump, Campo
// a través, Ciclocross, Gravel, HIIT, MTB, Spinning, TRX…" bajo una etiqueta que
// promete deportes. Ahora se elige primero el DEPORTE y después su MODALIDAD (filtrada
// por `sportId`). Lo que se persiste sigue siendo el `sportDisciplineId` de la
// modalidad: sólo cambia cómo se llega hasta él. De paso la identidad visual queda más
// limpia — el pictograma y el color salen del deporte padre, que ahora es una elección
// explícita del usuario y no una deducción a partir de la modalidad.

import { Button } from '@/components/ui/button';
import { ActivityIcon } from '@/components/ui/sport-icon';
import { useCreateActivityMutation } from '@/features/planning/activities';
import { type LibraryItem as ApiLibraryItem, useLibraryQuery } from '@/features/planning/library';
import { useActiveSeason } from '@/features/planning/seasons';
import { useCreateSessionMutation } from '@/features/planning/sessions';
import type { ActivityType, IntensityZone } from '@/lib/data/calendar-types';
import { getActivityMeta, isoDate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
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
import {
  Activity,
  Apple,
  ArrowLeft,
  Brain,
  Hand,
  Heart,
  Layers,
  type LucideIcon,
  X,
} from 'lucide-react';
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

// Mapea ActivityType al carril 0 | 1 | 2 (mismo criterio que el calendario).
function laneOfType(type: ActivityType): LaneRestriction {
  switch (type) {
    case 'running':
    case 'trail':
    case 'cycling':
    case 'cycling-road':
    case 'swimming':
    case 'strength':
    case 'brick':
    case 'mobility':
      return 0;
    case 'physio':
    case 'recovery':
    case 'psychology':
    case 'rest':
      return 1;
    case 'nutrition':
      return 2;
  }
}

// Lane explícito por id de health-item: los tests/análisis mapean a `rest`
// (lane 1) pero suplementación va a lane 2 aunque mapsTo sea `nutrition`.
const HEALTH_LANE_BY_ID: Record<string, LaneRestriction> = {
  physio: 1,
  recovery: 1,
  test: 1,
  blood: 1,
  nutrition: 2,
  supplement: 2,
};

type LibrarySource = 'mine' | 'favorite' | 'coach' | 'siku';
type ModalStep = 'browse' | 'form';

interface SportDef {
  id: string;
  label: string;
  description: string;
  letter: string;
  color: string;
  mapsTo: ActivityType;
}

const SPORTS: ReadonlyArray<SportDef> = [
  {
    id: 'swimming',
    label: 'Natación',
    description: 'Piscina o aguas abiertas',
    letter: 'N',
    color: 'oklch(0.62 0.16 240)',
    mapsTo: 'swimming',
  },
  {
    id: 'cycling',
    label: 'Ciclismo ruta',
    description: 'Bici de carretera',
    letter: 'C',
    color: 'oklch(0.72 0.17 55)',
    mapsTo: 'cycling-road',
  },
  {
    id: 'running',
    label: 'Carrera',
    description: 'Asfalto y pista',
    letter: 'R',
    color: 'oklch(0.62 0.21 25)',
    mapsTo: 'running',
  },
  {
    id: 'strength',
    label: 'Fuerza',
    description: 'Gym, home o crossfit',
    letter: 'F',
    color: 'oklch(0.58 0.22 295)',
    mapsTo: 'strength',
  },
  {
    id: 'triathlon',
    label: 'Triatlón',
    description: 'Brick / simulacros',
    letter: 'T',
    color: 'oklch(0.66 0.13 200)',
    mapsTo: 'brick',
  },
  {
    id: 'trail',
    label: 'Trail running',
    description: 'Carrera por montaña',
    letter: 'L',
    color: 'oklch(0.45 0.07 60)',
    mapsTo: 'trail',
  },
  {
    id: 'kayak',
    label: 'Kayak',
    description: 'Aguas tranquilas o bravas',
    letter: 'K',
    color: 'oklch(0.55 0.12 195)',
    mapsTo: 'swimming',
  },
  {
    id: 'hiking',
    label: 'Senderismo',
    description: 'Caminata por terreno natural',
    letter: 'S',
    color: 'oklch(0.62 0.15 145)',
    mapsTo: 'mobility',
  },
];

interface HealthDef {
  id: string;
  label: string;
  description: string;
  color: string;
  mapsTo: ActivityType;
  /** Override directo del icon-id (CUSTOM_ICONS) — necesario porque META.nutrition es
   *  genérico y no debe llevar customSportIcon (contagiaría TODAS las sesiones nutrition).
   *  El dispatch granular vive aquí. */
  customIconId?: string;
}

const HEALTH_ITEMS: ReadonlyArray<HealthDef> = [
  {
    id: 'physio',
    label: 'Fisioterapia',
    description: 'Sesión con profesional',
    color: 'oklch(0.62 0.21 25)',
    mapsTo: 'physio',
  },
  {
    id: 'recovery',
    label: 'Recovery',
    description: 'Masaje, sauna o baño frío',
    color: 'oklch(0.66 0.13 200)',
    mapsTo: 'recovery',
  },
  {
    id: 'test',
    label: 'Test fisiológico',
    description: 'VO2max, FTP, lactato',
    color: 'oklch(0.58 0.22 295)',
    mapsTo: 'rest',
  },
  {
    id: 'blood',
    label: 'Análisis sangre',
    description: 'Marcadores hematológicos',
    color: 'oklch(0.62 0.21 25)',
    mapsTo: 'rest',
  },
  {
    id: 'nutrition',
    label: 'Alimentación',
    description: 'Pauta semanal personalizada',
    color: 'oklch(0.62 0.15 145)',
    mapsTo: 'nutrition',
    customIconId: 'alimentacion',
  },
  {
    id: 'supplement',
    label: 'Suplementación',
    description: 'Pre / intra / post entreno',
    color: 'oklch(0.72 0.17 55)',
    mapsTo: 'nutrition',
    customIconId: 'supplementation',
  },
];

const LIBRARY_TABS: ReadonlyArray<{ id: LibrarySource; label: string }> = [
  { id: 'mine', label: 'Mis sesiones' },
  { id: 'favorite', label: 'Favoritas' },
  { id: 'coach', label: 'Compartidas por coach' },
  { id: 'siku', label: 'Plantillas SIKU' },
];

const ZONES: IntensityZone[] = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];

function getSportColor(type: ActivityType): string {
  const sport = SPORTS.find((s) => s.mapsTo === type);
  if (sport) return sport.color;
  return getActivityMeta(type).color;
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
 * en el `sportId` que se graba en la sesión. Kayak y canoa, que ni siquiera tienen
 * ActivityType propio, se guardaban literalmente como carreras a pie.
 *
 * `undefined` es una respuesta legítima: la disciplina sigue siendo seleccionable y
 * creable (al backend viaja su uuid real), simplemente se presenta neutra.
 */
function disciplineActivityType(code: string): ActivityType | undefined {
  return DISCIPLINE_CODE_TO_TYPE[normalizeSportCode(code)];
}

/**
 * Pictograma de la tesela de deporte. Sin glyph reconocido pinta el icono genérico —
 * nunca el de otro deporte. Hereda el color por `currentColor` del contenedor, que es
 * quien lleva el `colorHex` del catálogo.
 */
function SportTileGlyph({ glyph }: { glyph: SportGlyphName | undefined }) {
  if (!glyph)
    return <Activity size={14} strokeWidth={2.5} data-sport-glyph="generic" aria-hidden />;
  return <SportGlyph name={glyph} size={16} data-sport-glyph={glyph} />;
}

/**
 * A partir de cuántas modalidades el selector trae buscador.
 *
 * 10 y no otro número: en el catálogo de beta el deporte más poblado tiene 15
 * modalidades y el siguiente 7, así que el umbral cae en el hueco real de la
 * distribución — sólo el que de verdad obliga a rebuscar estrena buscador, y ninguna
 * lista corta paga el ruido de un campo de texto de más. En una lista de ~10 teselas a
 * dos o tres columnas se lee todo de un vistazo: escribir sería más lento que mirar.
 * No hay paginación a propósito: la cascada ya baja el máximo de 41 a 15, y paginar un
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

interface TipoDef {
  id: string;
  label: string;
  icon: LucideIcon;
  color: string;
  block: string;
}

const TIPOS: ReadonlyArray<TipoDef> = [
  {
    id: 'deporte',
    label: 'Deporte',
    icon: Activity,
    color: 'oklch(0.85 0.25 115)',
    block: 'deportiva',
  },
  {
    id: 'nutrition',
    label: 'Nutrición',
    icon: Apple,
    color: 'var(--color-success)',
    block: 'alimentacion',
  },
  {
    id: 'physio',
    label: 'Fisioterapia',
    icon: Hand,
    color: 'var(--color-sport-yoga)',
    block: 'recuperacion',
  },
  {
    id: 'psychology',
    label: 'Psicología',
    icon: Brain,
    color: 'var(--color-info)',
    block: 'recuperacion',
  },
  {
    id: 'recovery',
    label: 'Recovery',
    icon: Heart,
    color: 'var(--color-text-muted)',
    block: 'recuperacion',
  },
];

// Hueco por defecto del alta (HH:mm): mismo criterio que el drag&drop del
// calendario, que programa a las 09:00Z.
const START_HOUR_UTC = '09:00';

function formatHeaderDate(dateStr: string): string {
  if (!dateStr) return '';
  const dateObj = new Date(`${dateStr}T00:00:00Z`);
  const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' }).format(
    dateObj,
  );
  const day = dateObj.getUTCDate();
  const month = new Intl.DateTimeFormat('es-ES', { month: 'short', timeZone: 'UTC' }).format(
    dateObj,
  );
  // Capitalize first letter of weekday and month
  const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const cleanMonth = month.replace('.', '');
  const capMonth = cleanMonth.charAt(0).toUpperCase() + cleanMonth.slice(1);
  return `${capWeekday} · ${day} ${capMonth}`;
}

export function NewSessionModal({
  open,
  initialDate,
  initialActivity,
  initialSportDisciplineId,
  restrictToLane,
  onClose,
}: NewSessionModalProps) {
  const libraryQuery = useLibraryQuery();
  const libraryData = libraryQuery.data;

  // Catálogo REAL (GET /sports-catalog/{disciplines,sports}): la única fuente del
  // selector. Sin catálogo no hay sportDisciplineId que enviar → el modal lo dice y no
  // deja crear (nada de GUIDs inventados). Los DEPORTES ya no son sólo la fuente del
  // color: son el primer escalón de la cascada, así que sin ellos no hay selector.
  const disciplinesQuery = useSportDisciplinesQuery();
  const sportsQuery = useSportsQuery();

  const allDisciplines = useMemo(() => disciplinesQuery.data ?? [], [disciplinesQuery.data]);

  /**
   * Par deporte→modalidad preseleccionado al abrir. En creación va VACÍO a propósito
   * (ver `sportSelection`); sólo hay preselección si el modal se abre sobre una sesión
   * que ya existe. Se busca en el catálogo COMPLETO, sin filtrar por `isActive`: si la
   * modalidad de esa sesión se dio de baja después, seguirá viéndose y seleccionada.
   */
  const preselection: SportSelection = useMemo(() => {
    if (!initialSportDisciplineId) return EMPTY_SELECTION;
    const discipline = allDisciplines.find((d) => d.id === initialSportDisciplineId);
    return discipline
      ? { sportId: discipline.sportId, disciplineId: discipline.id }
      : EMPTY_SELECTION;
  }, [allDisciplines, initialSportDisciplineId]);

  // Modalidades ofrecibles: las activas del catálogo, más la de la sesión que se está
  // editando aunque esté de baja (no se puede perder una selección ya grabada).
  const disciplines = useMemo(
    () => allDisciplines.filter((d) => d.isActive || d.id === preselection.disciplineId),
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
   * pasa hoy a Piragüismo y a Trailrunning: como la actividad se graba contra la
   * modalidad, elegirlos dejaría al usuario atrapado ante una lista vacía y sin forma
   * de continuar. Ofrecer un deporte que no puede completar el flujo es prometer algo
   * que no se puede cumplir, así que se queda fuera.
   *
   * ⚠️ Esto es la contención, no el arreglo. La solución de fondo es de BACKEND:
   * sembrar modalidades para esos deportes en el catálogo de SportsCatalog. Mientras no
   * las tengan, el deporte no existe a efectos de alta y el frontend no puede inventarlas.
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

  const activeSeason = useActiveSeason();
  const createSessionMutation = useCreateSessionMutation();
  const createActivityMutation = useCreateActivityMutation();
  const isSaving = createSessionMutation.isPending || createActivityMutation.isPending;
  // Guarda de reentrada: isPending deshabilita botones, pero un segundo click puede
  // colarse en el mismo tick antes del re-render (el bug del doble POST en beta).
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [step, setStep] = useState<ModalStep>('browse');
  // `null` = sesion de una disciplina que el editor no reconoce: se presenta neutra.
  const [type, setType] = useState<ActivityType | null>('running');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? isoDate(new Date()));
  const [duration, setDuration] = useState<number | ''>(60);
  const [distance, setDistance] = useState<number | ''>('');
  const [zone, setZone] = useState<IntensityZone | null>(null);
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
    modalityOptions.find((d) => d.id === selection.disciplineId) ?? null;
  const selectedDisciplineId = selectedDiscipline?.id ?? null;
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
  };

  const handleSelectDiscipline = (disciplineId: string) => {
    setSportSelection({ sportId: selectedSportId, disciplineId });
  };

  useEffect(() => {
    if (open) {
      setStep(initialActivity ? 'form' : 'browse');
      setType(initialActivity?.type ?? null);
      setTitle(initialActivity?.label ?? '');
      setDate(initialDate ?? isoDate(new Date()));
      setDuration(60);
      setDistance('');
      setZone(null);
      setDescription('');
      setSelectedTipo('deporte');
      setSportSelection(null);
      setSubmitError(null);
    }
  }, [open, initialDate, initialActivity]);

  const filteredLibraryItems = useMemo(() => {
    if (!libraryData) return [];
    return libraryData.items.filter((item) => {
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
  }, [libraryData, selectedTipo, selectedSport]);

  /**
   * Flujo real de creación (CA-ALTA-008): 1) sesión prescriptiva con el título y la
   * fecha del día → 2) alta de la actividad planificada con la disciplina real, el
   * hueco del día y el sessionId como snapshot → 3) la mutación del alta invalida
   * ['planning','calendar'] (el evento aparece sin recargar) y se cierra el modal.
   * Cualquier fallo se muestra en el banner del modal, nunca solo en consola.
   */
  const runCreateFlow = async (input: { title: string; durationMin: number }) => {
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
    if (!activeSeason.id) {
      setSubmitError('No hay temporada activa: crea una temporada antes de programar sesiones.');
      return;
    }

    submittingRef.current = true;
    setSubmitError(null);
    try {
      const session = await createSessionMutation.mutateAsync({
        date,
        time: START_HOUR_UTC,
        seasonId: activeSeason.id,
        // Vocabulario del editor (R11): texto opaco para el backend, derivado del
        // code real de la disciplina — el uuid viaja solo en la actividad.
        //
        // Si el editor no reconoce la disciplina se manda su `code` del catálogo TAL
        // CUAL. Es igual de opaco y es verdad; antes se grababa `running`, así que una
        // sesión de kayak quedaba registrada como carrera a pie en el backend.
        sportId: disciplineActivityType(selectedDiscipline.code) ?? selectedDiscipline.code,
        title: input.title,
      });

      await createActivityMutation.mutateAsync({
        sportDisciplineId: selectedDiscipline.id,
        startAtUtc: `${date}T${START_HOUR_UTC}:00Z`,
        durationMinutes: input.durationMin,
        sessionId: session.id,
        seasonId: activeSeason.id,
      });

      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message
          ? err.message
          : 'No se pudo crear la sesión en el calendario.',
      );
    } finally {
      submittingRef.current = false;
    }
  };

  const handlePickLibraryDirect = (item: ApiLibraryItem) => {
    void runCreateFlow({
      title: item.name.trim(),
      durationMin: item.durationMin && item.durationMin > 0 ? item.durationMin : 60,
    });
  };

  const handleCreateBlank = () => {
    const mapsTo = selectedTipo === 'deporte' ? selectedSport : (selectedTipo as ActivityType);
    setType(mapsTo);
    setTitle('');
    setDuration(60);
    setDistance('');
    setZone(null);
    setDescription('');
    setStep('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    void runCreateFlow({
      title: title.trim(),
      durationMin: typeof duration === 'number' && duration > 0 ? duration : 60,
    });
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-[5%] z-50 flex max-h-[90vh] w-[min(680px,calc(100vw-32px))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-R011.C001-CAL-NewSessionModal"
        >
          <header className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 shrink-0">
            <div className="flex items-center gap-2.5">
              {step === 'form' && (
                <button
                  type="button"
                  onClick={() => setStep('browse')}
                  aria-label="Volver"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
                >
                  <ArrowLeft size={15} strokeWidth={2} />
                </button>
              )}
              <div>
                <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold leading-tight tracking-normal text-[color:var(--color-text-strong)]">
                  {step === 'browse' ? 'Nueva sesión' : 'Configurar sesión'}
                </Dialog.Title>
                <Dialog.Description className="mt-0.5 text-xs text-[color:var(--color-text-muted)] font-semibold">
                  {step === 'browse'
                    ? formatHeaderDate(date)
                    : `${type ? getActivityMeta(type).label : 'Sesión'} · Revisa y ajusta los detalles.`}
                </Dialog.Description>
              </div>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Cerrar"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[color:var(--color-border-soft)] text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
              >
                <X size={14} strokeWidth={2} />
              </button>
            </Dialog.Close>
          </header>

          {submitError && (
            <p
              role="alert"
              className="mx-6 mb-2 shrink-0 rounded-md border border-[color:var(--color-danger)] bg-[color:var(--color-danger)]/10 px-3 py-2 text-xs font-semibold text-[color:var(--color-danger)]"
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
              libraryLoading={libraryQuery.isPending}
              libraryError={libraryQuery.isError}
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
              zone={zone}
              setZone={setZone}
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
  libraryItems: ApiLibraryItem[];
  libraryLoading: boolean;
  libraryError: boolean;
  onPickLibrary: (item: ApiLibraryItem) => void;
  onCancel: () => void;
  onCreateBlank: () => void;
  isSaving?: boolean;
}) {
  const selectedSport = sportOptions.find((s) => s.id === selectedSportId) ?? null;
  const selectedModality = modalityOptions.find((m) => m.id === selectedDisciplineId) ?? null;
  // Sin modalidad no hay `sportDisciplineId` que enviar: CREAR se queda apagado en vez
  // de abrir el formulario para fallar al final.
  const missingModality = selectedTipo === 'deporte' && !selectedModality;
  const blocked = Boolean(isSaving) || catalogUnavailable || missingModality;
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-6 overflow-y-auto px-6 pb-6 pt-2">
        <section>
          <span className="mb-3 block font-mono text-[9px] font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]">
            Tipo
          </span>
          <div className="flex items-center gap-5">
            {TIPOS.map((t) => {
              const isSelected = selectedTipo === t.id;
              const IconComp = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTipo(t.id)}
                  disabled={isSaving}
                  className="flex flex-col items-center gap-1.5 focus:outline-none group shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <div
                    className={cn(
                      'w-12 h-12 rounded-full flex items-center justify-center transition-all border duration-200',
                      isSelected
                        ? 'border-[color:var(--color-primary)] ring-2 ring-[color:var(--color-primary-soft)] bg-[color:var(--color-surface)] scale-105'
                        : 'border-transparent bg-[color:var(--color-surface-muted)] hover:bg-[color:var(--color-surface-muted)]/80 group-hover:scale-105',
                    )}
                  >
                    <IconComp
                      size={20}
                      className="transition-colors duration-200 text-[color:var(--color-text-strong)]"
                    />
                  </div>
                  <span
                    className={cn(
                      'text-2xs font-bold transition-colors duration-200',
                      isSelected
                        ? 'text-[color:var(--color-text-strong)]'
                        : 'text-[color:var(--color-text-muted)]',
                    )}
                  >
                    {t.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {selectedTipo === 'deporte' && (
          <section className="animate-in fade-in duration-200">
            <span className="mb-3 block font-mono text-[9px] font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]">
              Deporte
            </span>
            {catalogUnavailable && (
              <p
                role="alert"
                className="rounded-md border border-[color:var(--color-danger)] bg-[color:var(--color-danger)]/10 px-3 py-2 text-xs font-semibold text-[color:var(--color-danger)]"
              >
                El catálogo de deportes no está disponible: no se pueden crear sesiones ahora mismo.
              </p>
            )}
            {!catalogUnavailable && catalogLoading && (
              <p className="text-xs font-semibold text-[color:var(--color-text-muted)]">
                Cargando deportes del catálogo…
              </p>
            )}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                      'group flex h-11 items-center gap-2 overflow-hidden rounded-xl border px-3 py-1.5 transition outline-none disabled:opacity-50 disabled:cursor-not-allowed',
                      isSelected
                        ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]'
                        : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] hover:bg-[color:var(--color-surface-muted)]',
                    )}
                  >
                    <span
                      className="flex size-7 shrink-0 items-center justify-center rounded-lg"
                      style={{
                        background: isSelected
                          ? `color-mix(in oklch, ${sport.color} 22%, transparent)`
                          : `color-mix(in oklch, ${sport.color} 12%, transparent)`,
                        color: sport.color,
                      }}
                      aria-hidden
                    >
                      <SportTileGlyph glyph={sport.glyph} />
                    </span>
                    <span className="text-xs font-bold leading-none truncate text-left text-[color:var(--color-text-strong)]">
                      {sport.label}
                    </span>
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

        <section className="flex-1 flex flex-col min-h-0 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[color:var(--color-text-strong)]">
            <Layers size={18} />
            <span>
              Biblioteca Sesiones{' '}
              {selectedTipo === 'deporte'
                ? (selectedModality?.name ?? selectedSport?.label ?? 'Deporte')
                : TIPOS.find((t) => t.id === selectedTipo)?.label}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto pr-1">
            <LibrarySection
              items={libraryItems}
              loading={libraryLoading}
              error={libraryError}
              scopeLabel={
                selectedTipo === 'deporte'
                  ? (selectedModality?.name ?? null)
                  : (TIPOS.find((t) => t.id === selectedTipo)?.label ?? null)
              }
              awaitingModality={missingModality}
              onPick={onPickLibrary}
              disabled={blocked}
            />
          </div>
        </section>
      </div>

      <footer className="flex items-center justify-between border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/20 px-6 py-4 shrink-0">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSaving}
          className="rounded-full border border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] px-6 py-2.5 text-xs font-bold text-[color:var(--color-text-strong)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onCreateBlank}
          disabled={blocked}
          className="flex items-center justify-center gap-1 rounded-full bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)] text-[color:var(--color-on-primary)] px-6 py-2.5 text-xs font-bold shadow-[var(--shadow-cta)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="text-sm font-semibold">+</span> CREAR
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
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="block font-mono text-[9px] font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]">
          Modalidad de {sport.label}
        </span>
        {showSearch && (
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={disabled}
            placeholder="Buscar modalidad…"
            aria-label="Buscar modalidad"
            className="h-8 w-full min-w-0 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-xs text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60 disabled:cursor-not-allowed sm:w-2/5"
          />
        )}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/30 px-3 py-4 text-center text-xs text-[color:var(--color-text-muted)]">
          Ninguna modalidad de {sport.label} coincide con «{query.trim()}».
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                  'flex h-10 items-center gap-2 overflow-hidden rounded-xl border px-3 py-1.5 text-left transition outline-none disabled:opacity-50 disabled:cursor-not-allowed',
                  isSelected
                    ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]'
                    : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] hover:bg-[color:var(--color-surface-muted)]',
                )}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: sport.color }}
                  aria-hidden
                />
                <span className="truncate text-xs font-semibold leading-none text-[color:var(--color-text-strong)]">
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
 * Antes sólo existían "hay sesiones" y "no hay": cargando y fallo se veían igual que un
 * catálogo vacío, así que un hueco sin explicación podía ser tanto una petición en
 * vuelo como un 500. Es la misma regla del CLAUDE.md ("un 500 no tumba la pantalla; los
 * errores son estados, no excepciones") un escalón más abajo: el vacío y el fallo se
 * dibujan, no se dejan en blanco. Mostrar "no hay sesiones" mientras la petición está en
 * vuelo es el error concreto que el orden de estos `if` impide.
 *
 * No hay un `EmptyState` reutilizable en el sistema de diseño (`shared/ui/patterns`
 * sigue documentado como pendiente), así que se replica el patrón de `library-view`:
 * caja de borde discontinuo con texto atenuado, todo con tokens del tema.
 */
function LibrarySection({
  items,
  loading,
  error,
  scopeLabel,
  awaitingModality,
  onPick,
  disabled,
}: {
  items: ApiLibraryItem[];
  loading: boolean;
  error: boolean;
  /** Qué se está mirando (modalidad o tipo), para que el vacío diga de QUÉ está vacío. */
  scopeLabel: string | null;
  awaitingModality: boolean;
  onPick: (item: ApiLibraryItem) => void;
  disabled?: boolean;
}) {
  if (awaitingModality) {
    return <LibraryHint>Elige un deporte y su modalidad para ver sus sesiones.</LibraryHint>;
  }

  if (loading) {
    return (
      <div role="status" className="flex flex-col gap-1.5">
        <span className="sr-only">Cargando sesiones de la biblioteca…</span>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="h-14 animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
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
    return (
      <LibraryHint>
        {scopeLabel
          ? `${scopeLabel} todavía no tiene sesiones en la biblioteca.`
          : 'Todavía no hay sesiones en la biblioteca para esta selección.'}
      </LibraryHint>
    );
  }

  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((item) => (
        <LibraryRow key={item.id} item={item} onPick={onPick} disabled={disabled} />
      ))}
    </ul>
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
        'flex min-h-32 items-center justify-center rounded-xl border border-dashed p-4 text-center text-xs',
        tone === 'danger'
          ? 'border-[color:var(--color-danger)] bg-[color:var(--color-danger)]/10 font-semibold text-[color:var(--color-danger)]'
          : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/30 text-[color:var(--color-text-muted)]',
      )}
    >
      {children}
    </p>
  );
}

function LibraryRow({
  item,
  onPick,
  disabled,
}: {
  item: ApiLibraryItem;
  onPick: (item: ApiLibraryItem) => void;
  disabled?: boolean;
}) {
  const activityType = item.sport as ActivityType;
  const accent = getSportColor(activityType);
  const subtitle = formatLibraryItemSubtitle(item);

  return (
    <li className="flex items-center gap-2 rounded-xl border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-2 hover:bg-[color:var(--color-surface-muted)]/40 transition-colors duration-150">
      <div className="flex flex-col gap-0.5 px-1 cursor-grab opacity-40 hover:opacity-85 text-[color:var(--color-text-faint)]">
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
      </div>

      <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
        <ActivityIcon
          icon={Activity}
          customSportIcon={activityType}
          size={18}
          strokeWidth={2}
          fill
        />
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-center pl-1">
        <span className="truncate text-xs font-bold text-[color:var(--color-text-strong)] leading-tight">
          {item.name}
        </span>
        <span className="truncate text-3xs font-semibold text-[color:var(--color-text-faint)] leading-normal mt-0.5">
          {subtitle}
        </span>
      </div>

      <button
        type="button"
        onClick={() => onPick(item)}
        disabled={disabled}
        aria-label={`Añadir ${item.name}`}
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] transition-all focus:outline-none',
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-olive)]',
        )}
      >
        <span className="text-sm font-semibold leading-none">+</span>
      </button>
    </li>
  );
}

function formatLibraryItemSubtitle(item: ApiLibraryItem): string {
  if (item.description && item.description.includes('min')) {
    return item.description;
  }
  const parts: string[] = [];
  if (item.durationMin) parts.push(`${item.durationMin} min`);
  if (item.description) parts.push(item.description);
  return parts.join(' · ');
}

interface FormStepProps {
  type: ActivityType | null;
  title: string;
  setTitle: (t: string) => void;
  date: string;
  setDate: (d: string) => void;
  duration: number | '';
  setDuration: (d: number | '') => void;
  distance: number | '';
  setDistance: (d: number | '') => void;
  zone: IntensityZone | null;
  setZone: (z: IntensityZone | null) => void;
  description: string;
  setDescription: (d: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  isSaving?: boolean;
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
  zone,
  setZone,
  description,
  setDescription,
  onSubmit,
  onClose,
  isSaving,
}: FormStepProps) {
  // Sin tipo reconocido la cabecerilla va NEUTRA (icono genérico, gris y etiqueta
  // sin deporte). Antes esto era imposible: toda disciplina desconocida entraba aquí
  // como running y el formulario se abría rotulado "Running".
  const meta = type ? getActivityMeta(type) : null;
  const badgeColor = meta ? meta.color : NEUTRAL_SPORT_COLOR;
  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 pb-5">
        <div
          className="flex items-center gap-2 rounded-md border border-[color:var(--color-border-soft)] px-3 py-2"
          style={{
            background: meta
              ? meta.surface
              : `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 14%, transparent)`,
          }}
        >
          {meta ? (
            <ActivityIcon
              icon={meta.icon}
              customSportIcon={meta.customSportIcon}
              size={14}
              strokeWidth={2}
              style={{ color: badgeColor }}
            />
          ) : (
            <Activity
              size={14}
              strokeWidth={2}
              style={{ color: badgeColor }}
              data-sport-glyph="generic"
              aria-hidden
            />
          )}
          <span className="text-xs font-semibold" style={{ color: badgeColor }}>
            {meta ? meta.label : 'Sesión'}
          </span>
        </div>

        <div>
          <FieldLabel>Nombre de la sesión</FieldLabel>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Rodaje Z2 + 4×30''"
            required
            autoFocus
            disabled={isSaving}
            className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Fecha</FieldLabel>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={isSaving}
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <FieldLabel>Duración (min)</FieldLabel>
            <input
              type="number"
              min={0}
              value={duration}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '') return setDuration('');
                const n = Math.max(0, Number(v));
                setDuration(Number.isFinite(n) ? n : '');
              }}
              disabled={isSaving}
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <FieldLabel>Distancia (km)</FieldLabel>
            <input
              type="number"
              step="0.1"
              min={0}
              value={distance}
              onChange={(e) => {
                const v = e.target.value;
                if (v === '') return setDistance('');
                const n = Math.max(0, Number(v));
                setDistance(Number.isFinite(n) ? n : '');
              }}
              disabled={isSaving}
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60 disabled:cursor-not-allowed"
            />
          </div>
          <div>
            <FieldLabel>Zona</FieldLabel>
            <div className="flex h-10 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5">
              {ZONES.map((z) => (
                <button
                  key={z}
                  type="button"
                  onClick={() => setZone(zone === z ? null : z)}
                  disabled={isSaving}
                  className={cn(
                    'flex-1 rounded-sm px-1 py-1 font-mono text-2xs font-semibold transition outline-none disabled:opacity-50 disabled:cursor-not-allowed',
                    zone === z
                      ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                      : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
                    'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                  )}
                  aria-pressed={zone === z}
                >
                  {z}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <FieldLabel>Notas (opcional)</FieldLabel>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Descripción, intervalos, condiciones…"
            disabled={isSaving}
            className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] resize-none disabled:opacity-60 disabled:cursor-not-allowed"
          />
        </div>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-6 py-3">
        <Dialog.Close asChild>
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={isSaving}>
            Cancelar
          </Button>
        </Dialog.Close>
        <Button type="submit" size="sm" disabled={!title.trim() || isSaving}>
          {isSaving ? 'Creando...' : 'Crear sesión'}
        </Button>
      </footer>
    </form>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 block font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
      {children}
    </span>
  );
}
