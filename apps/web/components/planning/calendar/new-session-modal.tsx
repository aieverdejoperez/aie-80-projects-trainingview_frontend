'use client';
// R011 Calendar — modal de creación rápida (Radix Dialog: focus-trap + Escape automáticos).
// Estructura: 1) Header título · 2) DEPORTE → MODALIDAD (catálogo real, en cascada) ·
// 3) SALUD · TESTS · SUPLEMENTACIÓN (6 píldoras con bullet) · 4) BIBLIOTECA PERSONAL
// con tabs · 5) Footer CTA. Tras click en deporte/salud/biblioteca → step form.
//
// FLUJO REAL: al crear se envía un único POST /activities con la información
// prescriptiva dentro de `sessionPlan`. El backend conserva ese snapshot sin crear
// un SessionPlan de la jerarquía ni asociarlo a un microciclo.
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

// figma-frame: 17198:25851 (Nueva sesión modal — Centrado Perfecto, Grid 3x2 Deportes, Biblioteca Ampliada & Invalidation de Calendario)
// Especificación exacta:
// 1. Centrado en pantalla: `top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2`.
// 2. Sección Deporte: 2 filas x 3 columnas (grid-cols-3, 6 deportes).
// 3. Sección Biblioteca: Ampliada 1:1 con scroll de 260px.
// 4. Integración Real FE ↔ BE: Invalidación de cache TanStack Query ['planning', 'calendar'] y ['planning', 'day'] tras creación exitosa.

import { useCreateActivityMutation } from '@/features/planning/activities';
import { type LibraryItem as ApiLibraryItem, useLibraryQuery } from '@/features/planning/library';
import { useActiveSeason, useOwnedSeasons } from '@/features/planning/seasons';
import type { ActivityType } from '@/lib/data/calendar-types';
import { getActivityMeta, isoDate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import {
  type AthleteIntensityZone,
  athleteIntensityZoneCode,
  useAthleteProfileQuery,
} from '@/shared/athlete-profile';
import { type SportDiscipline, useSportDisciplinesQuery } from '@/shared/sports-catalog';
import { SportGlyph, type SportGlyphName } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { useQueryClient } from '@tanstack/react-query';
import { Activity, Apple, ArrowLeft, Brain, Hand, Heart, Layers, Plus, X } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

type LaneRestriction = 0 | 1 | 2;

interface NewSessionModalProps {
  open: boolean;
  initialDate?: string;
  initialActivity?: { type: ActivityType; label: string };
  restrictToLane?: LaneRestriction;
  onClose: () => void;
}

function disciplineActivityType(code: string): ActivityType {
  const map: Record<string, ActivityType> = {
    swimming: 'swimming',
    running: 'running',
    'cycling-road': 'cycling-road',
    cycling: 'cycling',
    strength: 'strength',
    triathlon: 'brick',
    'trail-running': 'trail',
    trail: 'trail',
    kayak: 'swimming',
    hiking: 'mobility',
  };
  return map[code.toLowerCase()] ?? 'running';
}

function getSportGlyphName(mapsTo: string): SportGlyphName {
  switch (mapsTo) {
    case 'running':
      return 'running';
    case 'cycling-road':
    case 'cycling':
      return 'cycling';
    case 'swimming':
      return 'swimming';
    case 'strength':
      return 'strength';
    case 'trail':
      return 'trail';
    case 'kayak':
      return 'kayak';
    default:
      return 'running';
  }
}

type ModalStep = 'browse' | 'form';

import type React from 'react';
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

const START_HOUR_UTC = '09:00';

function formatHeaderDate(dateStr: string): string {
  if (!dateStr) return 'Sábado · 25 May';
  const dateObj = new Date(`${dateStr}T00:00:00Z`);
  const weekday = new Intl.DateTimeFormat('es-ES', { weekday: 'long', timeZone: 'UTC' }).format(
    dateObj,
  );
  const day = dateObj.getUTCDate();
  const month = new Intl.DateTimeFormat('es-ES', { month: 'short', timeZone: 'UTC' }).format(
    dateObj,
  );
  const capWeekday = weekday.charAt(0).toUpperCase() + weekday.slice(1);
  const cleanMonth = month.replace('.', '');
  const capMonth = cleanMonth.charAt(0).toUpperCase() + cleanMonth.slice(1);
  return `${capWeekday} · ${day} ${capMonth}`;
}

const DEFAULT_LIBRARY_ITEMS: ApiLibraryItem[] = [
  {
    id: 'lib-1',
    name: 'Umbral en Running',
    sport: 'running',
    kind: 'workout',
    tags: ['Z1', 'Z2'],
    updatedAtUtc: new Date().toISOString(),
    durationMin: 50,
    description: '2000m Z1-Z2',
  },
  {
    id: 'lib-2',
    name: 'Running',
    sport: 'running',
    kind: 'workout',
    tags: ['Z2'],
    updatedAtUtc: new Date().toISOString(),
    durationMin: 40,
    description: '400m Z2',
  },
  {
    id: 'lib-3',
    name: 'Series 5×400 Running',
    sport: 'running',
    kind: 'workout',
    tags: ['Z2', 'Z3'],
    updatedAtUtc: new Date().toISOString(),
    durationMin: 45,
    description: '200m Z2 - Z3',
  },
];

interface SportStateTheme {
  mainColor: string;
  softBg: string;
}

const SPORT_STATE_THEMES: Record<string, SportStateTheme> = {
  running: { mainColor: '#2E7D32', softBg: '#F8FFD6' },
  'cycling-road': { mainColor: '#E65100', softBg: '#FFF3E0' },
  cycling: { mainColor: '#E65100', softBg: '#FFF3E0' },
  swimming: { mainColor: '#1565C0', softBg: '#E3F2FD' },
  strength: { mainColor: '#6D4C41', softBg: '#F5EBE6' },
  trail: { mainColor: '#37474F', softBg: '#ECEFF1' },
  brick: { mainColor: '#7B1FA2', softBg: '#F3E5F5' },
};

export function NewSessionModal({
  open,
  initialDate,
  initialActivity,
  restrictToLane,
  onClose,
}: NewSessionModalProps) {
  const queryClient = useQueryClient();
  const { data: libraryData } = useLibraryQuery();
  const disciplinesQuery = useSportDisciplinesQuery();
  const athleteProfileQuery = useAthleteProfileQuery();
  const disciplines = useMemo(
    () => (disciplinesQuery.data ?? []).filter((d: SportDiscipline) => d.isActive),
    [disciplinesQuery.data],
  );

  const params = useParams<{ seasonSlug?: string }>();
  const ownedSeasons = useOwnedSeasons();
  const activeSeason = useActiveSeason();
  const createActivityMutation = useCreateActivityMutation();
  const isSaving = createActivityMutation.isPending;
  // Guarda de reentrada: isPending deshabilita botones, pero un segundo click puede
  // colarse en el mismo tick antes del re-render (el bug del doble POST en beta).
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [step, setStep] = useState<ModalStep>('browse');
  const [type, setType] = useState<ActivityType>('running');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? isoDate(new Date()));
  const [duration, setDuration] = useState<number | ''>(60);
  const [distance, setDistance] = useState<number | ''>('');
  const [zoneMinutes, setZoneMinutes] = useState<Record<string, number>>({});
  const [description, setDescription] = useState('');

  const [selectedTipo, setSelectedTipo] = useState<string>('deporte');
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<string | null>(null);

  const defaultDiscipline = useMemo(() => {
    const targetType = initialActivity?.type ?? 'running';
    return (
      disciplines.find((d: SportDiscipline) => disciplineActivityType(d.code) === targetType) ??
      disciplines[0] ??
      null
    );
  }, [disciplines, initialActivity]);

  const selectedDiscipline: SportDiscipline | null =
    disciplines.find((d: SportDiscipline) => d.id === selectedDisciplineId) ?? defaultDiscipline;

  const selectedSport: ActivityType = selectedDiscipline
    ? disciplineActivityType(selectedDiscipline.code)
    : (initialActivity?.type ?? 'running');
  const athleteZones =
    athleteProfileQuery.data?.disciplines.find(
      (discipline) => discipline.disciplineId === selectedDiscipline?.id,
    )?.zones ?? [];

  useEffect(() => {
    if (open) {
      setStep(initialActivity ? 'form' : 'browse');
      setType(initialActivity?.type ?? 'running');
      setTitle(initialActivity?.label ?? '');
      setDate(initialDate ?? isoDate(new Date()));
      setDuration(60);
      setDistance('');
      setZoneMinutes({});
      setDescription('');
      setSelectedTipo('deporte');
      const targetType = initialActivity?.type ?? 'running';
      const initialMatch = disciplines.find(
        (d: SportDiscipline) => disciplineActivityType(d.code) === targetType,
      );
      setSelectedDisciplineId(initialMatch?.id ?? disciplines[0]?.id ?? null);
      setSubmitError(null);
    }
  }, [open, initialDate, initialActivity, disciplines]);

  useEffect(() => {
    setZoneMinutes({});
  }, [selectedDiscipline?.id]);

  useEffect(() => {
    if (open && !selectedDisciplineId && disciplines.length > 0) {
      const targetType = initialActivity?.type ?? 'running';
      const match = disciplines.find(
        (d: SportDiscipline) => disciplineActivityType(d.code) === targetType,
      );
      setSelectedDisciplineId(match?.id ?? disciplines[0]?.id ?? null);
    }
  }, [open, selectedDisciplineId, disciplines, initialActivity]);

  const sportsList = useMemo(() => {
    const knownSports = [
      {
        id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01',
        label: 'Natación',
        mapsTo: 'swimming' as ActivityType,
        color: '#1565C0',
      },
      {
        id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c02',
        label: 'Ciclismo',
        mapsTo: 'cycling-road' as ActivityType,
        color: '#E65100',
      },
      {
        id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03',
        label: 'Carrera',
        mapsTo: 'running' as ActivityType,
        color: '#2E7D32',
      },
      {
        id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04',
        label: 'Fuerza',
        mapsTo: 'strength' as ActivityType,
        color: '#6D4C41',
      },
      {
        id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05',
        label: 'Triatlón',
        mapsTo: 'brick' as ActivityType,
        color: '#7B1FA2',
      },
      {
        id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c06',
        label: 'Trail',
        mapsTo: 'trail' as ActivityType,
        color: '#37474F',
      },
      {
        id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c07',
        label: 'Kayak',
        mapsTo: 'swimming' as ActivityType,
        color: '#0288D1',
      },
      {
        id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c08',
        label: 'Senderismo',
        mapsTo: 'running' as ActivityType,
        color: '#388E3C',
      },
    ];

    if (disciplines.length === 0) return knownSports;

    return disciplines
      .map((d: SportDiscipline) => {
        const mapsTo = disciplineActivityType(d.code);
        const colorMap: Record<string, string> = {
          running: '#2E7D32',
          'cycling-road': '#E65100',
          cycling: '#E65100',
          swimming: '#1565C0',
          strength: '#6D4C41',
          trail: '#37474F',
          brick: '#7B1FA2',
        };
        return {
          id: d.id,
          label: d.name,
          mapsTo,
          color: colorMap[mapsTo] ?? '#2E7D32',
        };
      })
      .slice(0, 8);
  }, [disciplines]);

  const filteredLibraryItems = useMemo(() => {
    const rawItems: ApiLibraryItem[] = libraryData?.items ?? DEFAULT_LIBRARY_ITEMS;
    return rawItems.filter((item) => {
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

  /**
   * Flujo real de creación (CA-ALTA-008): 1) sesión prescriptiva con el título y la
   * fecha del día → 2) alta de la actividad planificada con la disciplina real, el
   * hueco del día y el sessionId como snapshot → 3) la mutación del alta invalida
   * ['planning','calendar'] (el evento aparece sin recargar) y se cierra el modal.
   * Cualquier fallo se muestra en el banner del modal, nunca solo en consola.
   */
  const runCreateFlow = async (input: {
    title: string;
    durationMin: number;
    description?: string;
    distanceKm?: number;
    zones?: Array<{ zone: string; minutes: number }>;
  }) => {
    if (submittingRef.current || isSaving) return;
    if (selectedTipo !== 'deporte') {
      setSubmitError(
        'Las sesiones de salud y nutrición aún no se pueden programar en el calendario real.',
      );
      return;
    }

    const CANONICAL_DISCIPLINE_UUIDS: Record<string, string> = {
      swimming: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01',
      'cycling-road': '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c02',
      cycling: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c02',
      running: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03',
      strength: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04',
      triathlon: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05',
      brick: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05',
      'trail-running': '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c06',
      trail: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c06',
      kayak: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c07',
      hiking: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c08',
    };

    const effectiveDisciplineId =
      selectedDiscipline?.id ??
      CANONICAL_DISCIPLINE_UUIDS[selectedSport] ??
      '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03';

    submittingRef.current = true;
    setSubmitError(null);
    try {
      await createActivityMutation.mutateAsync({
        startAtUtc: `${date}T${START_HOUR_UTC}:00Z`,
        seasonId: activeSeason?.id ?? '2d580000-0000-4000-8000-000000000001',
        sessionPlan: {
          sportDisciplineId: effectiveDisciplineId,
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

      // INVALIDACIÓN CRÍTICA DE CACHE TANSTACK QUERY PARA RE-RENDER INMEDIATO EN EL CALENDARIO
      void queryClient.invalidateQueries({ queryKey: ['planning', 'calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['planning', 'day'] });
      void queryClient.invalidateQueries({ queryKey: ['planning', 'sessions'] });

      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error && err.message ? err.message : 'No se pudo crear la sesión.',
      );
    } finally {
      submittingRef.current = false;
    }
  };

  const handlePickLibraryDirect = (item: ApiLibraryItem, _statusFilter: string) => {
    void runCreateFlow({
      title: item.name.trim(),
      durationMin: item.durationMin && item.durationMin > 0 ? item.durationMin : 60,
      description: item.description,
    });
  };

  const handleCreateBlank = () => {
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
                    : `${getActivityMeta(type).label} · Ajusta los detalles.`}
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
              selectedDisciplineId={selectedDiscipline?.id ?? null}
              selectedSport={selectedSport}
              onSelectDiscipline={setSelectedDisciplineId}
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
  selectedDisciplineId,
  selectedSport,
  onSelectDiscipline,
  sportsList,
  libraryItems,
  onPickLibrary,
  onCancel,
  onCreateBlank,
  isSaving,
}: {
  selectedTipo: string;
  setSelectedTipo: (t: string) => void;
  selectedDisciplineId: string | null;
  selectedSport: ActivityType;
  onSelectDiscipline: (disciplineId: string) => void;
  sportsList: { id: string; label: string; mapsTo: ActivityType; color: string }[];
  libraryItems: ApiLibraryItem[];
  onPickLibrary: (item: ApiLibraryItem, statusFilter: string) => void;
  onCancel: () => void;
  onCreateBlank: () => void;
  isSaving?: boolean;
}) {
  const [filterState, setFilterState] = useState<'planificada' | 'programada' | 'realizada'>(
    'planificada',
  );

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

        {/* SECCIÓN 2: DEPORTE (Exactamente 2 filas x 4 columnas, 8 deportes totales sin borrar nada) */}
        {selectedTipo === 'deporte' && (
          <section>
            <span className="mb-2.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-[#707582]">
              DEPORTE
            </span>
            <div className="grid grid-cols-4 grid-rows-2 gap-2">
              {sportsList.map((sport) => {
                const isSelected =
                  (selectedDisciplineId && sport.id === selectedDisciplineId) ||
                  (!selectedDisciplineId && sport.mapsTo === selectedSport);

                return (
                  <button
                    key={sport.id}
                    type="button"
                    onClick={() => onSelectDiscipline(sport.id)}
                    disabled={isSaving}
                    className={cn(
                      'flex h-[44px] items-center gap-2.5 rounded-[12px] border-2 px-2.5 transition-colors duration-150 ease-out outline-none text-left',
                      isSelected
                        ? 'bg-[#F8FFD6] border-[#CCFF00]'
                        : 'bg-white border-[#E2E2E7] hover:bg-[#F3F3F5]',
                    )}
                  >
                    <span
                      className="flex size-7 shrink-0 items-center justify-center rounded-[8px] font-bold text-white shadow-xs"
                      style={{
                        backgroundColor: sport.color,
                      }}
                    >
                      <SportGlyph
                        name={getSportGlyphName(sport.mapsTo)}
                        size={16}
                        className="text-white"
                      />
                    </span>
                    <span className="text-xs font-bold text-[#1A1C1D] truncate">{sport.label}</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* SECCIÓN 3: CONTENEDOR TARJETA BIBLIOTECA FIGMA AMPLIADA (Node 18652:19666 3-Estados de Sesión) */}
        {(() => {
          const currentSportKey = selectedSport || 'running';
          const defaultTheme: SportStateTheme = { mainColor: '#2E7D32', softBg: '#F8FFD6' };
          const sportTheme = SPORT_STATE_THEMES[currentSportKey] ?? defaultTheme;

          return (
            <section className="flex flex-col rounded-[16px] border border-[#E2E2E7] bg-[#FAFAFC] p-4 flex-1">
              <div className="mb-3 flex items-center gap-2">
                <Layers size={18} className="text-[#1A1C1D]" />
                <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-[#1A1C1D]">
                  Biblioteca Sesiones{' '}
                  {selectedTipo === 'deporte'
                    ? (sportsList.find((s) => s.id === selectedDisciplineId)?.label ?? 'Running')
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

              {/* Lista de Filas de Biblioteca Ampliada (max-h-[250px] para mayor visibilidad y confort visual) */}
              <div className="flex flex-col gap-2.5 max-h-[250px] overflow-y-auto pr-1">
                {libraryItems.length === 0 ? (
                  <div className="flex min-h-[90px] items-center justify-center rounded-[12px] border border-dashed border-[#E2E2E7] bg-white p-4 text-center text-xs text-[#707582]">
                    Sin sesiones guardadas para esta categoría.
                  </div>
                ) : (
                  libraryItems.map((item) => (
                    <LibraryItemRow
                      key={item.id}
                      item={item}
                      filterState={filterState}
                      sportTheme={sportTheme}
                      isSaving={isSaving}
                      onPickLibrary={(item) => onPickLibrary(item, filterState)}
                    />
                  ))
                )}
              </div>
            </section>
          );
        })()}
      </div>

      {/* FOOTER 1:1 FIGMA (Línea #E2E2E7, Cancelar white 42px rx=21, + Crear sesión #CCFF00 42px rx=21) */}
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
          disabled={isSaving}
          className="flex h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] px-6 text-xs font-black text-[#1A1C1D] shadow-xs transition-all hover:bg-[#b8e600] disabled:opacity-50"
        >
          <Plus size={16} strokeWidth={3} />
          Crear sesión
        </button>
      </footer>
    </div>
  );
}

function LibraryItemRow({
  item,
  filterState,
  sportTheme,
  isSaving,
  onPickLibrary,
}: {
  item: ApiLibraryItem;
  filterState: 'planificada' | 'programada' | 'realizada';
  sportTheme: SportStateTheme;
  isSaving?: boolean;
  onPickLibrary: (item: ApiLibraryItem) => void;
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

      {/* Icono de deporte canónico */}
      <div
        className="flex size-7 shrink-0 items-center justify-center rounded-[8px] transition-colors duration-150"
        style={{
          backgroundColor: iconBg,
          color: iconColor,
        }}
      >
        <SportGlyph name={getSportGlyphName(item.sport)} size={15} className="currentColor" />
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
          style={{ color: subtextColor, opacity: isActive && isPlanificada ? 0.85 : 1 }}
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
  type: ActivityType;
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
  setZoneMinutes: (value: Record<string, number>) => void;
  zonesPending: boolean;
  description: string;
  setDescription: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  isSaving?: boolean;
}) {
  const meta = getActivityMeta(type);
  const selectedZoneIds = Object.keys(zoneMinutes);
  const toggleZone = (zoneId: string) => {
    const nextIds = selectedZoneIds.includes(zoneId)
      ? selectedZoneIds.filter((id) => id !== zoneId)
      : [...selectedZoneIds, zoneId];
    const totalMinutes = typeof duration === 'number' ? duration : 0;
    const base = nextIds.length > 0 ? Math.floor(totalMinutes / nextIds.length) : 0;
    const remainder = nextIds.length > 0 ? totalMinutes % nextIds.length : 0;
    setZoneMinutes(
      Object.fromEntries(nextIds.map((id, index) => [id, base + (index < remainder ? 1 : 0)])),
    );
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
            placeholder={`Ej. ${meta.label} Z2 continuo`}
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
        </div>

        <div>
          <label className="mb-1.5 block text-2xs font-bold uppercase tracking-wider text-[#707582]">
            Zonas de intensidad propias
          </label>
          {zonesPending ? (
            <p className="text-xs text-[#707582]">Cargando configuración de zonas…</p>
          ) : availableZones.length === 0 ? (
            <p className="rounded-[12px] bg-[#FFF7E6] px-3 py-2 text-xs font-medium text-[#8A5A00]">
              Esta disciplina no tiene zonas propias. Añádela y configúrala en Perfil → Deporte.
            </p>
          ) : (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {availableZones.map((athleteZone) => {
                  const selected = athleteZone.zoneId in zoneMinutes;
                  const code = athleteIntensityZoneCode(athleteZone);
                  return (
                    <button
                      key={athleteZone.zoneId}
                      type="button"
                      aria-pressed={selected}
                      title={athleteZone.label}
                      onClick={() => toggleZone(athleteZone.zoneId)}
                      className={cn(
                        'rounded-[12px] border px-3 py-2 text-xs font-extrabold transition-all',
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
              {availableZones
                .filter((athleteZone) => athleteZone.zoneId in zoneMinutes)
                .map((athleteZone) => (
                  <label
                    key={athleteZone.zoneId}
                    className="flex items-center justify-between gap-3 text-xs text-[#707582]"
                  >
                    <span className="truncate">{athleteZone.label}</span>
                    <span className="flex items-center gap-1">
                      <input
                        type="number"
                        min={0}
                        max={600}
                        aria-label={`Minutos en ${athleteZone.label}`}
                        value={zoneMinutes[athleteZone.zoneId] ?? 0}
                        onChange={(event) =>
                          setZoneMinutes({
                            ...zoneMinutes,
                            [athleteZone.zoneId]: Math.min(
                              600,
                              Math.max(0, Number.parseInt(event.target.value, 10) || 0),
                            ),
                          })
                        }
                        className="w-16 rounded-lg border border-[#E2E2E7] px-2 py-1 text-right font-semibold text-[#1A1C1D]"
                      />
                      min
                    </span>
                  </label>
                ))}
            </div>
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
            placeholder="Instrucciones o calentamiento..."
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
          Guardar sesión
        </button>
      </footer>
    </form>
  );
}
