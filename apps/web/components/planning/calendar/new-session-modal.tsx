'use client';

// figma-frame: 17198:25851 (Nueva sesión modal — Centrado Perfecto, Grid 3x2 Deportes, Biblioteca Ampliada & Invalidation de Calendario)
// Especificación exacta:
// 1. Centrado en pantalla: `top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2`.
// 2. Sección Deporte: 2 filas x 4 columnas (grid-cols-4, 8 deportes), + Selector en Cascada de Modalidades
// 3. Sección Biblioteca: Ampliada 1:1 con scroll de 260px.
// 4. Integración Real FE ↔ BE: Invalidación de cache TanStack Query tras creación exitosa, y lectura de colores/glyph reales del backend.

import { useCreateActivityMutation } from '@/features/planning/activities';
import { type LibraryItem as ApiLibraryItem, useLibraryQuery } from '@/features/planning/library';
import { useActiveSeason, useOwnedSeasons } from '@/features/planning/seasons';
import { resolveSeasonIdFromSlug } from '@/features/planning/seasons/lib/season-slug';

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
  initialSportDisciplineId?: string;
  restrictToLane?: LaneRestriction;
  onClose: () => void;
}

const DISCIPLINE_CODE_TO_TYPE: Record<string, ActivityType> = {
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
  natacion: 'swimming',
  'natacion-en-piscina': 'swimming',
  'aguas-abiertas': 'swimming',
  carrera: 'running',
  ciclismo: 'cycling',
  'ciclismo-en-ruta': 'cycling-road',
  fuerza: 'strength',
  triatlon: 'brick',
};

function disciplineActivityType(code: string): ActivityType | undefined {
  return DISCIPLINE_CODE_TO_TYPE[normalizeSportCode(code)];
}

function getSportGlyphName(mapsTo: string | null): SportGlyphName {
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

const MODALITY_SEARCH_THRESHOLD = 10;

interface SportOption {
  id: string;
  label: string;
  glyph: SportGlyphName | undefined;
  color: string;
  mapsTo: ActivityType;
}

interface SportSelection {
  sportId: string | null;
  disciplineId: string | null;
}

const EMPTY_SELECTION: SportSelection = { sportId: null, disciplineId: null };

export function NewSessionModal({
  open,
  initialDate,
  initialActivity,
  initialSportDisciplineId,
  restrictToLane,
  onClose,
}: NewSessionModalProps) {
  const queryClient = useQueryClient();
  const { data: libraryData } = useLibraryQuery();

  const disciplinesQuery = useSportDisciplinesQuery();
  const sportsQuery = useSportsQuery();

  const allDisciplines = useMemo(() => disciplinesQuery.data ?? [], [disciplinesQuery.data]);

  const preselection: SportSelection = useMemo(() => {
    if (!initialSportDisciplineId) return EMPTY_SELECTION;
    const discipline = allDisciplines.find((d) => d.id === initialSportDisciplineId);
    return discipline
      ? { sportId: discipline.sportId, disciplineId: discipline.id }
      : EMPTY_SELECTION;
  }, [allDisciplines, initialSportDisciplineId]);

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

  const sportOptions: SportOption[] = useMemo(
    () =>
      (sportsQuery.data ?? [])
        .filter((sport) => sport.isActive || sport.id === preselection.sportId)
        .filter((sport) => (disciplinesBySport.get(sport.id)?.length ?? 0) > 0)
        .map((sport) => ({
          id: sport.id,
          label: sport.name,
          glyph: sportGlyphForCode(sport.code),
          color: sportColor(sport),
          mapsTo: disciplineActivityType(sport.code) ?? 'running',
        })),
    [sportsQuery.data, disciplinesBySport, preselection.sportId],
  );

  const params = useParams<{ seasonSlug?: string }>();
  const ownedSeasons = useOwnedSeasons();
  const activeSeason = useActiveSeason();

  const currentSeasonId = useMemo(() => {
    if (params?.seasonSlug) {
      const resolved = resolveSeasonIdFromSlug(params.seasonSlug, ownedSeasons);
      if (resolved) return resolved;
    }
    return activeSeason?.id || ownedSeasons[0]?.id || '2d580000-0000-4000-8000-000000000001';
  }, [params?.seasonSlug, ownedSeasons, activeSeason?.id]);

  const createActivityMutation = useCreateActivityMutation();
  const isSaving = createActivityMutation.isPending;
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [step, setStep] = useState<ModalStep>('browse');
  const [type, setType] = useState<ActivityType | null>('running');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? isoDate(new Date()));
  const [duration, setDuration] = useState<number | ''>(60);
  const [distance, setDistance] = useState<number | ''>('');
  const [zone, setZone] = useState<IntensityZone | null>(null);
  const [description, setDescription] = useState('');

  const [selectedTipo, setSelectedTipo] = useState<string>('deporte');
  const [sportSelection, setSportSelection] = useState<SportSelection | null>(null);

  const selection = sportSelection ?? preselection;
  const selectedSportId = selection.sportId;

  const modalityOptions = useMemo(
    () => (selectedSportId ? (disciplinesBySport.get(selectedSportId) ?? []) : []),
    [disciplinesBySport, selectedSportId],
  );

  const selectedDiscipline: SportDiscipline | null =
    modalityOptions.find((d) => d.id === selection.disciplineId) ?? null;
  const selectedDisciplineId = selectedDiscipline?.id ?? null;

  const selectedSport: ActivityType | null = selectedDiscipline
    ? (disciplineActivityType(selectedDiscipline.code) ?? null)
    : null;

  const selectedSportColor: string | null | undefined =
    selectedTipo !== 'deporte'
      ? undefined
      : !sportsQuery.data
        ? null
        : (sportOptions.find((s) => s.id === selectedSportId)?.color ?? NEUTRAL_SPORT_COLOR);

  const handleSelectSport = (sportId: string) => {
    if (sportId === selectedSportId) return;
    setSportSelection({ sportId, disciplineId: null });
  };

  const handleSelectDiscipline = (disciplineId: string) => {
    setSportSelection({ sportId: selectedSportId, disciplineId });
  };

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

      let defaultSportSelection: SportSelection | null = null;
      if (initialActivity && sportOptions.length > 0) {
        const matchSport =
          sportOptions.find((s) => s.mapsTo === initialActivity.type) || sportOptions[0];
        if (matchSport) {
          const discList = disciplinesBySport.get(matchSport.id) || [];
          defaultSportSelection = { sportId: matchSport.id, disciplineId: discList[0]?.id ?? null };
        }
      } else if (!initialActivity && sportOptions.length > 0) {
        const firstSport = sportOptions[0];
        const discList = disciplinesBySport.get(firstSport.id) || [];
        defaultSportSelection = { sportId: firstSport.id, disciplineId: discList[0]?.id ?? null };
      }
      setSportSelection(defaultSportSelection);
      setSubmitError(null);
    }
  }, [open, initialDate, initialActivity, sportOptions.length]);

  const filteredLibraryItems = useMemo(() => {
    const rawItems: ApiLibraryItem[] = libraryData?.items ?? DEFAULT_LIBRARY_ITEMS;
    return rawItems.filter((item) => {
      if (selectedTipo === 'deporte') {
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

  const runCreateFlow = async (input: {
    title: string;
    durationMin: number;
    description?: string;
    distanceKm?: number;
    zone?: IntensityZone | null;
  }) => {
    if (submittingRef.current || isSaving) return;
    if (selectedTipo !== 'deporte') {
      setSubmitError(
        'Las sesiones de salud y nutrición aún no se pueden programar en el calendario real.',
      );
      return;
    }

    if (!selectedDisciplineId) {
      setSubmitError('Elige el deporte y la modalidad antes de crear la sesión.');
      return;
    }

    submittingRef.current = true;
    setSubmitError(null);
    try {
      await createActivityMutation.mutateAsync({
        startAtUtc: `${date}T${START_HOUR_UTC}:00Z`,
        seasonId: currentSeasonId,
        sessionPlan: {
          sportDisciplineId: selectedDisciplineId,
          name: input.title,
          type: 'training',
          durationMinutes: input.durationMin,
          intensity: 'moderate',
          description: input.description?.trim() ?? '',
          category: 'sport',
          distanceKm: input.distanceKm ?? null,
          zones: input.zone
            ? [
                {
                  zone: input.zone,
                  minutes: input.durationMin,
                  distanceKm: null,
                },
              ]
            : [],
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

  const handlePickLibraryDirect = (item: ApiLibraryItem) => {
    void runCreateFlow({
      title: item.name.trim(),
      durationMin: item.durationMin && item.durationMin > 0 ? item.durationMin : 60,
    });
  };

  const handleCreateBlank = () => {
    let mapsTo: ActivityType = 'running';
    if (selectedTipo === 'deporte') {
      mapsTo = selectedSport ?? 'running';
    } else {
      mapsTo = (selectedTipo as ActivityType) ?? 'running';
    }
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
      description,
      distanceKm: typeof distance === 'number' ? distance : undefined,
      zone,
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
              selectedSport={selectedSport}
              libraryItems={filteredLibraryItems}
              onPickLibrary={handlePickLibraryDirect}
              onCancel={onClose}
              onCreateBlank={handleCreateBlank}
              isSaving={isSaving}
            />
          ) : (
            <FormStep
              type={type}
              accentColor={selectedSportColor}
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
  selectedSport,
  libraryItems,
  onPickLibrary,
  onCancel,
  onCreateBlank,
  isSaving,
}: {
  selectedTipo: string;
  setSelectedTipo: (t: string) => void;
  selectedSportId: string | null;
  onSelectSport: (id: string) => void;
  selectedDisciplineId: string | null;
  onSelectDiscipline: (id: string) => void;
  sportOptions: SportOption[];
  modalityOptions: SportDiscipline[];
  selectedSport: ActivityType | null;
  libraryItems: ApiLibraryItem[];
  onPickLibrary: (item: ApiLibraryItem) => void;
  onCancel: () => void;
  onCreateBlank: () => void;
  isSaving?: boolean;
}) {
  const [filterState, setFilterState] = useState<'planificada' | 'programada' | 'realizada'>(
    'planificada',
  );

  const selectedSportObj = sportOptions.find((s) => s.id === selectedSportId) ?? null;
  const selectedModality = modalityOptions.find((m) => m.id === selectedDisciplineId) ?? null;
  const missingModality = selectedTipo === 'deporte' && !selectedModality;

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

        {/* SECCIÓN 2: DEPORTE (Exactamente 2 filas x 4 columnas) */}
        {selectedTipo === 'deporte' && (
          <section>
            <span className="mb-2.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-[#707582]">
              DEPORTE
            </span>
            <div className="grid grid-cols-4 grid-rows-2 gap-2">
              {sportOptions.slice(0, 8).map((sport) => {
                const isSelected = selectedSportId === sport.id;

                return (
                  <button
                    key={sport.id}
                    type="button"
                    onClick={() => onSelectSport(sport.id)}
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

            {/* Modalidades Cascade */}
            {selectedSportObj && (
              <ModalityPicker
                key={selectedSportObj.id}
                sport={selectedSportObj}
                modalities={modalityOptions}
                selectedDisciplineId={selectedDisciplineId}
                onSelectDiscipline={onSelectDiscipline}
                disabled={isSaving}
              />
            )}
          </section>
        )}

        {/* SECCIÓN 3: CONTENEDOR TARJETA BIBLIOTECA FIGMA AMPLIADA (Node 18652:19666 3-Estados de Sesión) */}
        {(() => {
          const sportColorValue =
            selectedSportId && selectedTipo === 'deporte'
              ? (sportOptions.find((s) => s.id === selectedSportId)?.color ?? NEUTRAL_SPORT_COLOR)
              : NEUTRAL_SPORT_COLOR;

          return (
            <section className="flex flex-col rounded-[16px] border border-[#E2E2E7] bg-[#FAFAFC] p-4 flex-1">
              <div className="mb-3 flex items-center gap-2">
                <Layers size={18} className="text-[#1A1C1D]" />
                <h3 className="font-[family-name:var(--font-display)] text-sm font-bold text-[#1A1C1D]">
                  Biblioteca Sesiones{' '}
                  {selectedTipo === 'deporte'
                    ? (selectedModality?.name ?? selectedSportObj?.label ?? 'Running')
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
                {missingModality ? (
                  <div className="flex min-h-[90px] items-center justify-center rounded-[12px] border border-dashed border-[#E2E2E7] bg-white p-4 text-center text-xs text-[#707582]">
                    Elige un deporte y su modalidad para ver sus sesiones.
                  </div>
                ) : libraryItems.length === 0 ? (
                  <div className="flex min-h-[90px] items-center justify-center rounded-[12px] border border-dashed border-[#E2E2E7] bg-white p-4 text-center text-xs text-[#707582]">
                    Sin sesiones guardadas para esta categoría.
                  </div>
                ) : (
                  libraryItems.map((item) => (
                    <LibraryItemRow
                      key={item.id}
                      item={item}
                      filterState={filterState}
                      sportColorValue={sportColorValue}
                      isSaving={isSaving}
                      onPickLibrary={(item) => onPickLibrary(item)}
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
          disabled={isSaving || missingModality}
          className="flex h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] px-6 text-xs font-black text-[#1A1C1D] shadow-xs transition-all hover:bg-[#b8e600] disabled:opacity-50"
        >
          <Plus size={16} strokeWidth={3} />
          Crear sesión
        </button>
      </footer>
    </div>
  );
}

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
  const normalizedQuery = normalizeSportCode(query);
  const visible =
    showSearch && normalizedQuery
      ? modalities.filter((m) => normalizeSportCode(m.name).includes(normalizedQuery))
      : modalities;

  return (
    <div className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="block font-mono text-[10px] font-bold uppercase tracking-wider text-[#707582]">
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
            className="h-8 w-full min-w-0 rounded-[8px] border border-[#E2E2E7] bg-white px-2.5 text-xs text-[#1A1C1D] outline-none transition focus:border-[#CCFF00] sm:w-2/5"
          />
        )}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-[12px] border border-dashed border-[#E2E2E7] bg-[#F3F3F5]/30 px-3 py-4 text-center text-xs text-[#707582]">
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
                  'flex h-10 items-center gap-2 overflow-hidden rounded-[12px] border px-3 py-1.5 text-left transition outline-none disabled:opacity-50 disabled:cursor-not-allowed',
                  isSelected
                    ? 'border-[#CCFF00] bg-[#F8FFD6]'
                    : 'border-[#E2E2E7] bg-white hover:bg-[#F3F3F5]',
                )}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ background: sport.color }}
                  aria-hidden
                />
                <span className="truncate text-xs font-semibold leading-none text-[#1A1C1D]">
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

function LibraryItemRow({
  item,
  filterState,
  sportColorValue,
  isSaving,
  onPickLibrary,
}: {
  item: ApiLibraryItem;
  filterState: 'planificada' | 'programada' | 'realizada';
  sportColorValue: string;
  isSaving?: boolean;
  onPickLibrary: (item: ApiLibraryItem) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [isSelected, setIsSelected] = useState(false);

  const isActive = isHovered || isSelected;
  const isProgramada = filterState === 'programada';
  const isRealizada = filterState === 'realizada';
  const isPlanificada = filterState === 'planificada';

  const softBg = `color-mix(in oklch, ${sportColorValue} 12%, white)`;

  const rowBg = isActive
    ? isProgramada
      ? sportColorValue
      : isRealizada
        ? '#F3F3F5'
        : softBg
    : '#FFFFFF';

  const rowBorder = isActive ? (isProgramada ? 'transparent' : sportColorValue) : '#E2E2E7';

  const borderStyleClass = isActive && isPlanificada ? 'border-dashed' : 'border-solid';

  const textColor = isActive
    ? isProgramada
      ? '#FFFFFF'
      : isRealizada
        ? '#1A1C1D'
        : sportColorValue
    : '#1A1C1D';

  const subtextColor = isActive
    ? isProgramada
      ? 'rgba(255, 255, 255, 0.85)'
      : isRealizada
        ? '#707582'
        : sportColorValue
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
        : sportColorValue
    : '#1A1C1D';

  const btnBg = isActive
    ? isProgramada
      ? 'rgba(255, 255, 255, 0.3)'
      : isRealizada
        ? '#E2E2E7'
        : sportColorValue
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
                : sportColorValue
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

      {/* Botón de añadir (+) */}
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
  accentColor,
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
}: {
  type: ActivityType | null;
  accentColor?: string | null;
  title: string;
  setTitle: (v: string) => void;
  date: string;
  setDate: (v: string) => void;
  duration: number | '';
  setDuration: (v: number | '') => void;
  distance: number | '';
  setDistance: (v: number | '') => void;
  zone: IntensityZone | null;
  setZone: (v: IntensityZone | null) => void;
  description: string;
  setDescription: (v: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
  isSaving?: boolean;
}) {
  const meta = type ? getActivityMeta(type) : null;
  const ZONES: IntensityZone[] = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];
  const catalogPending = accentColor === null;
  const badgeColor = accentColor ?? meta?.color ?? NEUTRAL_SPORT_COLOR;

  return (
    <form onSubmit={onSubmit} className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-4 overflow-y-auto px-6 pb-6 pt-4">
        {/* Cabecera visual del deporte (heredado de la modalidad en el selector) */}
        <div
          className="flex items-center gap-2 rounded-md border border-[#E2E2E7] px-3 py-2 w-max"
          style={{
            background: catalogPending
              ? undefined
              : `color-mix(in oklch, ${badgeColor} 14%, transparent)`,
          }}
        >
          {meta ? (
            <Activity size={14} strokeWidth={2} style={{ color: badgeColor }} />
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
        </div>

        <div>
          <label className="mb-1.5 block text-2xs font-bold uppercase tracking-wider text-[#707582]">
            Zona de Intensidad
          </label>
          <div className="flex items-center gap-2">
            {ZONES.map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZone(zone === z ? null : z)}
                className={cn(
                  'flex-1 rounded-[12px] border py-2 text-xs font-extrabold transition-all',
                  zone === z
                    ? 'border-2 border-[#CCFF00] bg-[#F8FFD6] text-[#1A1C1D]'
                    : 'border-[#E2E2E7] bg-white text-[#707582] hover:bg-[#F3F3F5]',
                )}
              >
                {z}
              </button>
            ))}
          </div>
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
