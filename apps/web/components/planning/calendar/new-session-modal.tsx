'use client';
// R011 Calendar — modal de creación rápida (Radix Dialog: focus-trap + Escape automáticos).
// Estructura: 1) Header título · 2) DEPORTES (8 tarjetas con avatar circular + letra) ·
// 3) SALUD · TESTS · SUPLEMENTACIÓN (6 píldoras con bullet) · 4) BIBLIOTECA PERSONAL
// con tabs (Mis sesiones · Favoritas · Compartidas por coach · Plantillas SIKU) ·
// 5) Footer CTA "Ver biblioteca completa". Tras click en deporte/salud/biblioteca → step form.

import { Button } from '@/components/ui/button';
import { ActivityIcon } from '@/components/ui/sport-icon';
import {
  useActivitiesCatalogQuery,
  useConfigureActivityMutation,
  useScheduleActivityMutation,
} from '@/features/planning/activities';
import { type LibraryItem as ApiLibraryItem, useLibraryQuery } from '@/features/planning/library';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { ActivityType, CalendarSession, IntensityZone } from '@/lib/data/calendar-types';
import { getActivityMeta, isoDate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useQueryClient } from '@tanstack/react-query';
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

function formatSportLabel(mapsTo: ActivityType, originalLabel: string): string {
  switch (mapsTo) {
    case 'running':
      return 'Running';
    case 'cycling':
    case 'cycling-road':
      return 'Ciclismo';
    case 'swimming':
      return 'Natación';
    case 'strength':
      return 'Fuerza';
    case 'trail':
      return 'Trail';
    case 'brick':
      return 'Triatlón';
    default:
      return originalLabel;
  }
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

  const queryClient = useQueryClient();
  const { data: catalogData } = useActivitiesCatalogQuery();
  const { data: libraryData } = useLibraryQuery();

  const configureMutation = useConfigureActivityMutation();
  const scheduleMutation = useScheduleActivityMutation();
  const isSaving = configureMutation.isPending || scheduleMutation.isPending;

  const [step, setStep] = useState<ModalStep>('browse');
  const [type, setType] = useState<ActivityType>('running');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? isoDate(new Date()));
  const [duration, setDuration] = useState<number | ''>(60);
  const [distance, setDistance] = useState<number | ''>('');
  const [zone, setZone] = useState<IntensityZone | null>(null);
  const [description, setDescription] = useState('');

  const [selectedTipo, setSelectedTipo] = useState<string>('deporte');
  const [selectedSport, setSelectedSport] = useState<ActivityType>('running');

  useEffect(() => {
    if (open) {
      setStep(initialActivity ? 'form' : 'browse');
      setType(initialActivity?.type ?? 'running');
      setTitle(initialActivity?.label ?? '');
      setDate(initialDate ?? isoDate(new Date()));
      setDuration(60);
      setDistance('');
      setZone(null);
      setDescription('');
      setSelectedTipo('deporte');
      setSelectedSport('running');
    }
  }, [open, initialDate, initialActivity]);

  const sportsList = useMemo(() => {
    const list: { id: string; label: string; mapsTo: ActivityType; color: string }[] = [];
    const order = ['running', 'cycling-road', 'swimming', 'strength', 'trail', 'brick'];
    const added = new Set<string>();

    if (catalogData) {
      for (const mapsTo of order) {
        const act = catalogData.activities.find((a) => a.mapsTo === mapsTo);
        if (act) {
          list.push({
            id: act.id,
            label: formatSportLabel(mapsTo as ActivityType, act.label),
            mapsTo: mapsTo as ActivityType,
            color: getSportColor(mapsTo as ActivityType),
          });
          added.add(mapsTo);
        }
      }
      for (const act of catalogData.activities) {
        if (
          (act.category === 'sports' || act.category === 'health-fitness') &&
          !added.has(act.mapsTo)
        ) {
          list.push({
            id: act.id,
            label: formatSportLabel(act.mapsTo as ActivityType, act.label),
            mapsTo: act.mapsTo as ActivityType,
            color: getSportColor(act.mapsTo as ActivityType),
          });
          added.add(act.mapsTo);
        }
      }
    } else {
      return SPORTS.map((s) => ({
        id: s.id,
        label: formatSportLabel(s.mapsTo, s.label),
        mapsTo: s.mapsTo,
        color: s.color,
      }));
    }
    return list;
  }, [catalogData]);

  const filteredLibraryItems = useMemo(() => {
    if (!libraryData) return [];
    return libraryData.items.filter((item) => {
      if (selectedTipo === 'deporte') {
        const itemSport = item.sport;
        if (selectedSport === 'running') return itemSport === 'running' || itemSport === 'trail';
        if (selectedSport === 'cycling-road' || selectedSport === 'cycling')
          return itemSport === 'cycling-road' || itemSport === 'cycling';
        return itemSport === selectedSport;
      }
      return item.sport === selectedTipo;
    });
  }, [libraryData, selectedTipo, selectedSport]);

  const handlePickLibraryDirect = async (item: ApiLibraryItem) => {
    const activityType = item.sport as ActivityType;
    try {
      const activity = await configureMutation.mutateAsync({
        title: item.name,
        blocks: [],
        sport: activityType,
        block:
          selectedTipo === 'deporte'
            ? 'deportiva'
            : TIPOS.find((t) => t.id === selectedTipo)?.block || 'deportiva',
      });

      const startAtUtc = `${date}T09:00:00Z`;
      await scheduleMutation.mutateAsync({
        activityId: activity.activityId,
        body: {
          startAtUtc,
          durationMinutes: item.durationMin || 60,
        },
      });

      const sess: CalendarSession = {
        id: activity.activityId,
        date,
        type: activityType,
        title: item.name.trim(),
        description: item.description?.trim() || undefined,
        metrics: {
          durationMin: item.durationMin || undefined,
        },
        status: 'planned',
        source: 'manual',
        athleteId,
      };
      addSession(sess);

      queryClient.invalidateQueries({ queryKey: ['planning', 'calendar'] });
      onClose();
    } catch (err) {
      console.error('Error scheduling library item:', err);
    }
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      const activity = await configureMutation.mutateAsync({
        title: title.trim(),
        blocks: [],
        sport: type,
        block:
          selectedTipo === 'deporte'
            ? 'deportiva'
            : TIPOS.find((t) => t.id === selectedTipo)?.block || 'deportiva',
      });

      const startAtUtc = `${date}T09:00:00Z`;
      await scheduleMutation.mutateAsync({
        activityId: activity.activityId,
        body: {
          startAtUtc,
          durationMinutes: typeof duration === 'number' && duration > 0 ? duration : 60,
        },
      });

      const sess: CalendarSession = {
        id: activity.activityId,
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

      queryClient.invalidateQueries({ queryKey: ['planning', 'calendar'] });
      onClose();
    } catch (err) {
      console.error('Error creating session:', err);
    }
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
                    : `${getActivityMeta(type).label} · Revisa y ajusta los detalles.`}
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
              selectedTipo={selectedTipo}
              setSelectedTipo={setSelectedTipo}
              selectedSport={selectedSport}
              setSelectedSport={setSelectedSport}
              sportsList={sportsList}
              libraryItems={filteredLibraryItems}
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
  selectedSport,
  setSelectedSport,
  sportsList,
  libraryItems,
  onPickLibrary,
  onCancel,
  onCreateBlank,
  isSaving,
}: {
  selectedTipo: string;
  setSelectedTipo: (t: string) => void;
  selectedSport: ActivityType;
  setSelectedSport: (s: ActivityType) => void;
  sportsList: { id: string; label: string; mapsTo: ActivityType; color: string }[];
  libraryItems: ApiLibraryItem[];
  onPickLibrary: (item: ApiLibraryItem) => void;
  onCancel: () => void;
  onCreateBlank: () => void;
  isSaving?: boolean;
}) {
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
            <div className="grid grid-cols-3 gap-2">
              {sportsList.map((sport) => {
                const isSelected = selectedSport === sport.mapsTo;
                return (
                  <button
                    key={sport.mapsTo}
                    type="button"
                    onClick={() => setSelectedSport(sport.mapsTo)}
                    disabled={isSaving}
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
                      <ActivityIcon
                        icon={Activity}
                        customSportIcon={sport.mapsTo}
                        size={14}
                        strokeWidth={2.5}
                        fill
                      />
                    </span>
                    <span className="text-xs font-bold leading-none truncate text-left text-[color:var(--color-text-strong)]">
                      {sport.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="flex-1 flex flex-col min-h-0 border-t border-[color:var(--color-border-soft)] pt-4">
          <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[color:var(--color-text-strong)]">
            <Layers size={18} />
            <span>
              Biblioteca Sesiones{' '}
              {selectedTipo === 'deporte'
                ? formatSportLabel(selectedSport, 'Deporte')
                : TIPOS.find((t) => t.id === selectedTipo)?.label}
            </span>
          </div>

          <div className="flex-1 overflow-y-auto pr-1">
            {libraryItems.length === 0 ? (
              <div className="flex min-h-[120px] items-center justify-center rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/30 p-4 text-center text-xs text-[color:var(--color-text-muted)]">
                Sin sesiones guardadas para este tipo.
              </div>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {libraryItems.map((item) => (
                  <LibraryRow
                    key={item.id}
                    item={item}
                    onPick={onPickLibrary}
                    disabled={isSaving}
                  />
                ))}
              </ul>
            )}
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
          disabled={isSaving}
          className="flex items-center justify-center gap-1 rounded-full bg-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-deep)] text-[color:var(--color-on-primary)] px-6 py-2.5 text-xs font-bold shadow-[var(--shadow-cta)] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span className="text-sm font-semibold">+</span> CREAR
        </button>
      </footer>
    </div>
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
  type: ActivityType;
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
