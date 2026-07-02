'use client';

import {
  buildSeasonSlug,
  usePlanningCreatorStore,
  withSeasonSlug,
} from '@/features/planning/seasons';
import { ROUTES } from '@/lib/routes/gen';
// R011 Calendar — modal de creación rápida (Radix Dialog: focus-trap + Escape automáticos).
// Estructura: 1) Header título · 2) DEPORTES (8 tarjetas con avatar circular + letra) ·
// 3) SALUD · TESTS · SUPLEMENTACIÓN (6 píldoras con bullet) · 4) BIBLIOTECA PERSONAL
// con tabs (Mis sesiones · Favoritas · Compartidas por coach · Plantillas SIKU) ·
// 5) Footer CTA "Ver biblioteca completa". Tras click en deporte/salud/biblioteca → step form.

import { Button } from '@/components/ui/button';
import { ActivityIcon } from '@/components/ui/sport-icon';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { ActivityType, CalendarSession, IntensityZone } from '@/lib/data/calendar-types';
import { getActivityMeta, isoDate } from '@/lib/data/calendar-utils';
import { Link } from '@/lib/i18n/link';
import { SPORTS_CATALOG } from '@/lib/onboarding/sports-catalog';
import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { Activity, ArrowLeft, ArrowRight, LayoutGrid, Search, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type LaneRestriction = 0 | 1 | 2;

interface NewSessionModalProps {
  open: boolean;
  initialDate?: string;
  initialActivity?: { type: ActivityType; label: string };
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

interface LibraryItem {
  id: string;
  title: string;
  type: ActivityType;
  source: LibrarySource;
  durationMin?: number;
  distanceKm?: number;
  zone?: IntensityZone;
  description?: string;
  metaShort: string; // ej. "Carrera · 52 min · zonas Z3-Z4"
}

const LIBRARY: ReadonlyArray<LibraryItem> = [
  // Mis sesiones
  {
    id: 'lib-1',
    title: 'Serie 6×400 a CV',
    type: 'running',
    source: 'mine',
    durationMin: 52,
    zone: 'Z4',
    description: '6×400m a velocidad crítica · 90" rec',
    metaShort: 'Carrera · 52 min · zonas Z3-Z4',
  },
  {
    id: 'lib-2',
    title: 'Rodaje suave Z2',
    type: 'running',
    source: 'mine',
    durationMin: 60,
    distanceKm: 10,
    zone: 'Z2',
    description: 'Rodaje aeróbico continuo en Z1-Z2',
    metaShort: 'Carrera · 60 min · Z1-Z2',
  },
  {
    id: 'lib-3',
    title: 'Técnica + Series 4×100',
    type: 'swimming',
    source: 'mine',
    durationMin: 45,
    distanceKm: 1.5,
    description: '400wu · 8×50 técnica · 4×100 umbral',
    metaShort: 'Natación · 45 min · 1.500m',
  },
  {
    id: 'lib-4',
    title: 'Salida grupo Track',
    type: 'cycling',
    source: 'mine',
    durationMin: 90,
    distanceKm: 35,
    zone: 'Z3',
    description: 'Salida grupal en Z3 con paradas técnicas',
    metaShort: 'Ciclismo · 90 min · 35 km',
  },
  {
    id: 'lib-5',
    title: 'Push-Pull Hipertrofia A',
    type: 'strength',
    source: 'mine',
    durationMin: 75,
    description: '6 ejercicios · 4×8 reps · 90" rec',
    metaShort: 'Fuerza · 75 min · 6 ejercicios',
  },
  {
    id: 'lib-6',
    title: 'Largo Z2 + sprints',
    type: 'cycling',
    source: 'mine',
    durationMin: 240,
    distanceKm: 100,
    zone: 'Z2',
    description: 'Salida larga Z2 con 6 sprints de 20"',
    metaShort: 'Ciclismo · 4h · 100 km',
  },

  // Favoritas
  {
    id: 'lib-fav-1',
    title: "Tempo 40'",
    type: 'running',
    source: 'favorite',
    durationMin: 45,
    distanceKm: 9,
    zone: 'Z3',
    description: "10' wu · 25' tempo · 10' cd",
    metaShort: 'Carrera · 45 min · Z3',
  },
  {
    id: 'lib-fav-2',
    title: "Sweet Spot 3×15'",
    type: 'cycling',
    source: 'favorite',
    durationMin: 80,
    distanceKm: 32,
    zone: 'Z3',
    description: "3×15' SST · 5' rec",
    metaShort: 'Ciclismo · 80 min · 32 km',
  },
  {
    id: 'lib-fav-3',
    title: 'CSS 12×100',
    type: 'swimming',
    source: 'favorite',
    durationMin: 60,
    distanceKm: 2.4,
    zone: 'Z4',
    description: '12×100 a Critical Swim Speed',
    metaShort: 'Natación · 60 min · 2.4 km',
  },

  // Coach
  {
    id: 'lib-coach-1',
    title: 'Brick Run-Bike (coach)',
    type: 'brick',
    source: 'coach',
    durationMin: 220,
    description: '90 km bike + 20 km run a ritmo objetivo',
    metaShort: 'Triatlón · 3h 40m · 110 km',
  },
  {
    id: 'lib-coach-2',
    title: 'Activación pre-carrera',
    type: 'running',
    source: 'coach',
    durationMin: 26,
    distanceKm: 4,
    description: 'Activación neuromuscular + 3×30" progresivos',
    metaShort: 'Carrera · 26 min · 4 km',
  },

  // SIKU
  {
    id: 'lib-siku-1',
    title: "Auto · Umbral 4×8'",
    type: 'cycling',
    source: 'siku',
    durationMin: 80,
    distanceKm: 30,
    zone: 'Z4',
    description: 'Generado por SIKU según CTL/ATL actuales',
    metaShort: 'Ciclismo · 80 min · Z4',
  },
  {
    id: 'lib-siku-2',
    title: 'Auto · Recuperación activa',
    type: 'running',
    source: 'siku',
    durationMin: 30,
    distanceKm: 5,
    zone: 'Z1',
    description: 'Trote suave de recuperación tras sesión de carga',
    metaShort: 'Carrera · 30 min · Z1',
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

export function NewSessionModal({
  open,
  initialDate,
  initialActivity,
  restrictToLane,
  onClose,
}: NewSessionModalProps) {
  const addSession = useCalendarStore((s) => s.addSession);
  const athleteId = useCalendarStore((s) => s.athleteId);

  const [step, setStep] = useState<ModalStep>('browse');
  const [activeTab, setActiveTab] = useState<LibrarySource>('mine');
  const [type, setType] = useState<ActivityType>('running');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? isoDate(new Date()));
  const [duration, setDuration] = useState<number | ''>(60);
  const [distance, setDistance] = useState<number | ''>('');
  const [zone, setZone] = useState<IntensityZone | null>(null);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (open) {
      setStep(initialActivity ? 'form' : 'browse');
      setActiveTab('mine');
      setType(initialActivity?.type ?? 'running');
      setTitle(initialActivity?.label ?? '');
      setDate(initialDate ?? isoDate(new Date()));
      setDuration(60);
      setDistance('');
      setZone(null);
      setDescription('');
    }
  }, [open, initialDate, initialActivity]);

  const tabItems = useMemo(
    () =>
      LIBRARY.filter(
        (l) =>
          l.source === activeTab &&
          (restrictToLane === undefined || laneOfType(l.type) === restrictToLane),
      ),
    [activeTab, restrictToLane],
  );

  const visibleSports = useMemo(
    () => (restrictToLane === undefined || restrictToLane === 0 ? SPORTS : []),
    [restrictToLane],
  );
  const visibleHealth = useMemo(
    () =>
      restrictToLane === undefined
        ? HEALTH_ITEMS
        : HEALTH_ITEMS.filter((h) => HEALTH_LANE_BY_ID[h.id] === restrictToLane),
    [restrictToLane],
  );

  const pickSport = (sport: SportDef) => {
    setType(sport.mapsTo);
    setTitle('');
    setDuration(60);
    setDistance('');
    setZone(null);
    setDescription('');
    setStep('form');
  };

  const pickHealth = (item: HealthDef) => {
    setType(item.mapsTo);
    setTitle(item.label);
    setDuration(item.id === 'test' || item.id === 'blood' ? 30 : 45);
    setDistance('');
    setZone(null);
    setDescription('');
    setStep('form');
  };

  const pickLibrary = (item: LibraryItem) => {
    setType(item.type);
    setTitle(item.title);
    setDuration(item.durationMin ?? '');
    setDistance(item.distanceKm ?? '');
    setZone(item.zone ?? null);
    setDescription(item.description ?? '');
    setStep('form');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const sess: CalendarSession = {
      id: `sess_${Date.now().toString(36)}`,
      date,
      type,
      title: title.trim(),
      description: description.trim() || undefined,
      metrics: {
        durationMin: typeof duration === 'number' && duration > 0 ? duration : undefined,
        distanceKm: typeof distance === 'number' && distance > 0 ? distance : undefined,
        intensityZone: zone ?? undefined,
      },
      status: 'planned',
      source: 'manual',
      athleteId,
    };
    addSession(sess);
    onClose();
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-[5%] z-50 flex max-h-[90vh] w-[min(680px,calc(100vw-32px))] -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-R011.C001-CAL-NewSessionModal"
        >
          <header className="flex items-start justify-between gap-3 px-6 pt-5 pb-4">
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
                <Dialog.Description className="mt-0.5 text-xs text-[color:var(--color-text-muted)]">
                  {step === 'browse'
                    ? 'Selecciona deporte, plantilla o sesión guardada'
                    : `${getActivityMeta(type).label} · revisa y ajusta los detalles.`}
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

          {step === 'browse' ? (
            <BrowseStep
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              tabItems={tabItems}
              sports={visibleSports}
              health={visibleHealth}
              onPickSport={pickSport}
              onPickHealth={pickHealth}
              onPickLibrary={pickLibrary}
              dateForCatalog={date}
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
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface BrowseStepProps {
  activeTab: LibrarySource;
  setActiveTab: (t: LibrarySource) => void;
  tabItems: ReadonlyArray<LibraryItem>;
  sports: ReadonlyArray<SportDef>;
  health: ReadonlyArray<HealthDef>;
  onPickSport: (s: SportDef) => void;
  onPickHealth: (h: HealthDef) => void;
  onPickLibrary: (l: LibraryItem) => void;
  dateForCatalog: string;
}

// MRU caps por sección — el resto se ve en el catálogo completo (/season/activities).
// Grid 3 columnas · ≥3 filas · 9 items por sección como mínimo.
const MRU_SPORTS_LIMIT = 9;
const MRU_HEALTH_LIMIT = 9;
const LIBRARY_LIMIT = 5;

function BrowseStep({
  activeTab,
  setActiveTab,
  tabItems,
  sports,
  health,
  onPickSport,
  onPickHealth,
  onPickLibrary,
  dateForCatalog,
}: BrowseStepProps) {
  const [searchQuery, setSearchQuery] = useState('');
  // Catálogo bajo el slug de la temporada activa (/season/<slug>/activities).
  const seasonActiveId = usePlanningCreatorStore((s) => s.active.id);
  const seasonActiveName = usePlanningCreatorStore((s) => s.active.name);
  const activitiesPathname = withSeasonSlug(
    ROUTES.app.season.bySeason.activities(),
    buildSeasonSlug({ id: seasonActiveId, name: seasonActiveName }),
  );

  // 3 divisiones del calendario: lane 0 (sports) · lane 1 (recovery+pro) · lane 2 (nutrition).
  // Los sports vienen ya filtrados desde el padre por restrictToLane (si aplica).
  // health combina lane 1 + lane 2 — los separamos aquí por HEALTH_LANE_BY_ID.
  const sportsMRU = sports.slice(0, MRU_SPORTS_LIMIT);
  const healthLane1 = health
    .filter((h) => (HEALTH_LANE_BY_ID[h.id] ?? 1) === 1)
    .slice(0, MRU_HEALTH_LIMIT);
  const healthLane2 = health
    .filter((h) => HEALTH_LANE_BY_ID[h.id] === 2)
    .slice(0, MRU_HEALTH_LIMIT);

  // Library: filtro por buscador + cap 5. Filtra por título e (si aplica) descripción.
  const filteredLibrary = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q ? tabItems.filter((it) => it.title.toLowerCase().includes(q)) : tabItems;
    return filtered.slice(0, LIBRARY_LIMIT);
  }, [tabItems, searchQuery]);

  const hasMoreLibrary =
    (searchQuery.trim()
      ? tabItems.filter((it) => it.title.toLowerCase().includes(searchQuery.trim().toLowerCase()))
          .length
      : tabItems.length) > LIBRARY_LIMIT;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pb-4">
        {/* DEPORTES (lane 0) — MRU. Resto en catálogo /season/activities. */}
        {sportsMRU.length > 0 && (
          <section>
            <div className="mb-2 flex items-baseline justify-between gap-2">
              <SectionLabel count={sports.length}>Deportes</SectionLabel>
              <Link
                href={{
                  pathname: activitiesPathname,
                  query: { date: dateForCatalog, from: 'calendar' },
                }}
                className="flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-[color:var(--color-text-strong)] transition outline-none hover:bg-[color:var(--color-primary-soft)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
              >
                <LayoutGrid size={11} strokeWidth={2.25} />
                Ver todas las actividades
                <ArrowRight size={11} strokeWidth={2.25} />
              </Link>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {sportsMRU.map((sport) => (
                <SportCard key={sport.id} sport={sport} onPick={onPickSport} />
              ))}
            </div>
          </section>
        )}

        {/* RECUPERACIÓN · TESTS · PROFESIONAL (lane 1) */}
        {healthLane1.length > 0 && (
          <section className="border-t border-[color:var(--color-border-soft)] pt-4 first:border-t-0 first:pt-0">
            <SectionLabel count={healthLane1.length}>
              Recuperación · Tests · Profesional
            </SectionLabel>
            <div className="grid grid-cols-3 gap-2">
              {healthLane1.map((item) => (
                <HealthPill key={item.id} item={item} onPick={onPickHealth} />
              ))}
            </div>
          </section>
        )}

        {/* NUTRICIÓN · SUPLEMENTACIÓN (lane 2) */}
        {healthLane2.length > 0 && (
          <section className="border-t border-[color:var(--color-border-soft)] pt-4 first:border-t-0 first:pt-0">
            <SectionLabel count={healthLane2.length}>Nutrición · Suplementación</SectionLabel>
            <div className="grid grid-cols-3 gap-2">
              {healthLane2.map((item) => (
                <HealthPill key={item.id} item={item} onPick={onPickHealth} />
              ))}
            </div>
          </section>
        )}

        {/* BIBLIOTECA PERSONAL — buscador + cap 5 */}
        <section className="border-t border-[color:var(--color-border-soft)] pt-4">
          <SectionLabel>Biblioteca personal</SectionLabel>
          <div
            role="tablist"
            aria-label="Origen de plantillas"
            className="-mx-1 mb-2 flex flex-wrap items-center gap-0.5"
          >
            {LIBRARY_TABS.map((tab) => {
              const active = tab.id === activeTab;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'rounded-md px-2.5 py-1.5 text-xs font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                    active
                      ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                      : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Search input */}
          <div className="relative mb-2">
            <Search
              size={13}
              strokeWidth={2.25}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[color:var(--color-text-faint)]"
              aria-hidden
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar en biblioteca…"
              aria-label="Buscar sesiones en biblioteca"
              className="w-full rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-1.5 pl-7 pr-2.5 text-xs text-[color:var(--color-text)] placeholder:text-[color:var(--color-text-faint)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
            />
          </div>

          {filteredLibrary.length === 0 ? (
            <div className="flex min-h-[80px] items-center justify-center rounded-lg border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-4 text-center text-xs text-[color:var(--color-text-muted)]">
              {searchQuery.trim()
                ? `Sin resultados para "${searchQuery.trim()}"`
                : 'Sin sesiones en este origen.'}
            </div>
          ) : (
            <ul className="flex flex-col">
              {filteredLibrary.map((item) => (
                <LibraryRow key={item.id} item={item} onPick={onPickLibrary} />
              ))}
            </ul>
          )}

          {hasMoreLibrary && (
            <p className="mt-2 text-center font-mono text-2xs uppercase tracking-widest text-[color:var(--color-text-faint)]">
              Mostrando {filteredLibrary.length} primeras · refina con buscador
            </p>
          )}
        </section>
      </div>

      {/* Footer */}
      <footer className="border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 px-6 py-3">
        <button
          type="button"
          className="flex w-full items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold text-[color:var(--color-text-strong)] transition hover:bg-[color:var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          Ver biblioteca completa
          <ArrowRight size={13} strokeWidth={2} />
        </button>
      </footer>
    </div>
  );
}

// Card horizontal idéntica a la del activity catalog (CMP-R011.C002-ACT-Card).
// Layout simétrico: border-left accent · icon-slot 52px · label + description en 2 líneas truncate.
// Render del icono vía <ActivityIcon> con dispatch global por sport.id (consume CUSTOM_ICONS).
function SportCard({ sport, onPick }: { sport: SportDef; onPick: (s: SportDef) => void }) {
  const fallbackLucide = SPORTS_CATALOG.find((s) => s.slug === sport.id)?.icon ?? Activity;
  return (
    <button
      type="button"
      onClick={() => onPick(sport)}
      className="group flex h-11 items-stretch gap-2 overflow-hidden rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-1 pl-1 pr-2.5 transition outline-none hover:-translate-y-px hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] hover:shadow-[var(--shadow-sm)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
      style={{ borderLeftColor: sport.color, borderLeftWidth: 2 }}
    >
      <span
        className="flex w-[52px] shrink-0 items-center justify-center self-stretch rounded-md"
        style={{
          background: `color-mix(in oklch, ${sport.color} 16%, transparent)`,
          color: sport.color,
        }}
        aria-hidden
      >
        <ActivityIcon
          icon={fallbackLucide}
          customSportIcon={sport.id}
          size={20}
          strokeWidth={2}
          fill
        />
      </span>
      <div className="min-w-0 flex-1 self-center text-left">
        <div className="truncate text-xs font-semibold leading-tight text-[color:var(--color-text-strong)]">
          {sport.label}
        </div>
        <div className="truncate text-2xs leading-tight text-[color:var(--color-text-muted)]">
          {sport.description}
        </div>
      </div>
    </button>
  );
}

// Card horizontal simétrica para health items (recuperación · tests · pro · nutrición).
// Misma estructura que SportCard pero sin custom icon (lucide del meta del calendar).
function HealthPill({ item, onPick }: { item: HealthDef; onPick: (h: HealthDef) => void }) {
  const meta = getActivityMeta(item.mapsTo);
  // customIconId tiene prioridad sobre meta.customSportIcon: permite dispatch granular
  // (e.g. 'alimentacion' vs 'supplementation' aunque ambos comparten ActivityType 'nutrition').
  const customIcon = item.customIconId ?? meta.customSportIcon;
  return (
    <button
      type="button"
      onClick={() => onPick(item)}
      className="group flex h-11 items-stretch gap-2 overflow-hidden rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] py-1 pl-1 pr-2.5 transition outline-none hover:-translate-y-px hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] hover:shadow-[var(--shadow-sm)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
      style={{ borderLeftColor: item.color, borderLeftWidth: 2 }}
    >
      <span
        className="flex w-[52px] shrink-0 items-center justify-center self-stretch rounded-md"
        style={{
          background: `color-mix(in oklch, ${item.color} 16%, transparent)`,
          color: item.color,
        }}
        aria-hidden
      >
        <ActivityIcon
          icon={meta.icon}
          customSportIcon={customIcon}
          size={20}
          strokeWidth={2}
          fill
        />
      </span>
      <div className="min-w-0 flex-1 self-center text-left">
        <div className="truncate text-xs font-semibold leading-tight text-[color:var(--color-text-strong)]">
          {item.label}
        </div>
        <div className="truncate text-2xs leading-tight text-[color:var(--color-text-muted)]">
          {item.description}
        </div>
      </div>
    </button>
  );
}

function LibraryRow({
  item,
  onPick,
}: {
  item: LibraryItem;
  onPick: (i: LibraryItem) => void;
}) {
  const accent = getSportColor(item.type);
  return (
    <li>
      <button
        type="button"
        onClick={() => onPick(item)}
        className="group flex w-full items-center gap-3 rounded-md py-2.5 pr-2 text-left transition outline-none hover:bg-[color:var(--color-surface-muted)] focus-visible:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
      >
        <span
          className="ml-1 h-9 w-1 shrink-0 rounded-full"
          style={{ background: accent }}
          aria-hidden
        />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="truncate text-sm font-semibold text-[color:var(--color-text-strong)]">
            {item.title}
          </span>
          <span className="truncate text-xs text-[color:var(--color-text-muted)]">
            {item.metaShort}
          </span>
        </div>
        <span className="flex shrink-0 items-center gap-1 pr-1 text-xs font-semibold text-[color:var(--color-text-strong)] transition group-hover:gap-1.5">
          Añadir
          <ArrowRight size={12} strokeWidth={2.25} />
        </span>
      </button>
    </li>
  );
}

interface FormStepProps {
  type: ActivityType;
  title: string;
  setTitle: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  duration: number | '';
  setDuration: (v: number | '') => void;
  distance: number | '';
  setDistance: (v: number | '') => void;
  zone: IntensityZone | null;
  setZone: (z: IntensityZone | null) => void;
  description: string;
  setDescription: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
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
}: FormStepProps) {
  const meta = getActivityMeta(type);
  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 pb-5">
        <div
          className="flex items-center gap-2 rounded-md border border-[color:var(--color-border-soft)] px-3 py-2"
          style={{ background: meta.surface }}
        >
          <ActivityIcon
            icon={meta.icon}
            customSportIcon={meta.customSportIcon}
            size={14}
            strokeWidth={2}
            style={{ color: meta.color }}
          />
          <span className="text-xs font-semibold" style={{ color: meta.color }}>
            {meta.label}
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
            className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Fecha</FieldLabel>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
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
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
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
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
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
                  className={cn(
                    'flex-1 rounded-sm px-1 py-1 font-mono text-2xs font-semibold transition outline-none',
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
            className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-sm text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] resize-none"
          />
        </div>
      </div>

      <footer className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-6 py-3">
        <Dialog.Close asChild>
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancelar
          </Button>
        </Dialog.Close>
        <Button type="submit" size="sm" disabled={!title.trim()}>
          Crear sesión
        </Button>
      </footer>
    </form>
  );
}

function SectionLabel({
  children,
  count,
}: {
  children: React.ReactNode;
  count?: number;
}) {
  return (
    <div className="mb-2 flex items-baseline gap-1.5">
      <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-muted)]">
        {children}
      </span>
      {count !== undefined && (
        <span className="font-mono text-2xs font-semibold text-[color:var(--color-text-faint)]">
          ({count})
        </span>
      )}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 block font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
      {children}
    </span>
  );
}
