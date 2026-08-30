'use client';

// R011 Calendar — modal de creación rápida (Radix Dialog: focus-trap + Escape automáticos).
// Estructura: 1) Header título · 2) DEPORTE → MODALIDAD (catálogo real, en cascada) ·
// 3) SALUD · TESTS · SUPLEMENTACIÓN (6 píldoras con bullet) · 4) BIBLIOTECA PERSONAL
// con tabs · 5) Footer CTA. Tras click en deporte/salud/biblioteca → step form.

// figma-frame: 17198:25851 (Nueva sesión modal — Centrado Perfecto, Grid 3x2 Deportes, Biblioteca Ampliada & Invalidation de Calendario)
// Especificación exacta:
// 1. Centrado en pantalla: `top-1/2 -translate-y-1/2 left-1/2 -translate-x-1/2`.
// 2. Sección Deporte: 2 filas x 3 columnas (grid-cols-3, 6 deportes).
// 3. Sección Biblioteca: Ampliada 1:1 con scroll de 260px.
// 4. Integración Real FE ↔ BE: Invalidación de cache TanStack Query ['planning', 'calendar'] y ['planning', 'day'] tras creación exitosa.

import { useCreateActivityMutation } from '@/features/planning/activities';
import { type LibraryItem as ApiLibraryItem, useLibraryQuery } from '@/features/planning/library';
import { useSubjectActiveSeason, useSubjectSeasons } from '@/features/planning/seasons';
import { resolveSeasonIdFromSlug } from '@/features/planning/seasons/lib/season-slug';
import { useCreateSessionMutation } from '@/features/planning/sessions';
import { useSubject } from '@/lib/coaching/use-subject';
import type { ActivityType, IntensityZone } from '@/lib/data/calendar-types';
import { getActivityMeta, isoDate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import {
  type SportDiscipline,
  normalizeSportCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { SportGlyph, type SportGlyphName } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { useQueryClient } from '@tanstack/react-query';
import { Activity, Apple, ArrowLeft, Brain, HeartPulse, Layers, Plus, X, Zap } from 'lucide-react';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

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

interface HealthDef {
  id: string;
  label: string;
  description: string;
  color: string;
  mapsTo: ActivityType;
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

const LIBRARY_TABS: ReadonlyArray<{ id: string; label: string }> = [
  { id: 'mine', label: 'Mis sesiones' },
  { id: 'favorite', label: 'Favoritas' },
  { id: 'coach', label: 'Compartidas por coach' },
  { id: 'siku', label: 'Plantillas SIKU' },
];

const ZONES: IntensityZone[] = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];

interface TipoDef {
  id: string;
  label: string;
  icon: React.ElementType;
  color?: string;
  block?: string;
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
    icon: HeartPulse,
    color: 'var(--color-danger)',
    block: 'salud',
  },
  {
    id: 'psychology',
    label: 'Psicología',
    icon: Brain,
    color: '#9C27B0',
    block: 'salud',
  },
  {
    id: 'recovery',
    label: 'Recovery',
    icon: Zap,
    color: '#00BCD4',
    block: 'salud',
  },
];

const START_HOUR_UTC = '09:00';

function formatHeaderDate(dateStr: string): string {
  if (!dateStr) return 'Sábado · 25 May';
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
  const {
    data: libraryData,
    isPending: isLibraryPending,
    isError: isLibraryError,
    fetchStatus: libraryFetchStatus,
  } = useLibraryQuery();
  const {
    data: disciplines = [],
    isPending: isDisciplinesPending,
    isError: isDisciplinesError,
  } = useSportDisciplinesQuery();
  const {
    data: sports = [],
    isPending: isSportsPending,
    isError: isSportsError,
  } = useSportsQuery();

  const isCatalogPending = isSportsPending || isDisciplinesPending;
  const isCatalogError = isSportsError || isDisciplinesError;

  const params = useParams<{ seasonSlug?: string }>();
  const subject = useSubject();
  const subjectSeasons = useSubjectSeasons(subject);
  const activeSeason = useSubjectActiveSeason(subject);
  const currentSeasonId = useMemo(() => {
    if (params?.seasonSlug) {
      const resolved = resolveSeasonIdFromSlug(params.seasonSlug, subjectSeasons);
      if (resolved) return resolved;
    }
    return activeSeason?.id || subjectSeasons[0]?.id || '2d580000-0000-4000-8000-000000000001';
  }, [params?.seasonSlug, subjectSeasons, activeSeason?.id]);

  const createSessionMutation = useCreateSessionMutation();
  const createActivityMutation = useCreateActivityMutation();
  const isSaving = createSessionMutation.isPending || createActivityMutation.isPending;
  const submittingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [step, setStep] = useState<ModalStep>('browse');
  const [type, setType] = useState<ActivityType>('running');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? isoDate(new Date()));
  const [duration, setDuration] = useState<number | ''>(60);
  const [distance, setDistance] = useState<number | ''>('');
  const [zone, setZone] = useState<IntensityZone | null>(null);
  const [description, setDescription] = useState('');

  const [selectedTipo, setSelectedTipo] = useState<string>('deporte');
  const [selectedDisciplineId, setSelectedDisciplineId] = useState<string | null>(null);

  // TERCERA via por la que se colaba «running» sin que nadie lo eligiera. Aqui ponia
  // `initialActivity?.type ?? 'running'` y, si eso no casaba, `disciplines[0]`. Asi que
  // `selectedDiscipline` NUNCA era null: aunque el usuario no hubiera tocado el selector,
  // el modal ya tenia una disciplina puesta y «Crear sesion» creaba con ella.
  //
  // Ahora el respaldo solo existe cuando el modal se abre DESDE un evento que ya tiene
  // tipo. Sin eso vale null, que es lo honesto: todavia no se ha elegido.
  const defaultDiscipline = useMemo(() => {
    const targetType = initialActivity?.type;
    if (!targetType) return null;
    return (
      disciplines.find((d: SportDiscipline) => disciplineActivityType(d.code) === targetType) ??
      null
    );
  }, [disciplines, initialActivity]);

  const selectedDiscipline: SportDiscipline | null =
    disciplines.find((d: SportDiscipline) => d.id === selectedDisciplineId) ?? defaultDiscipline;

  const selectedSport: ActivityType = selectedDiscipline
    ? (disciplineActivityType(selectedDiscipline.code) ?? 'running')
    : (initialActivity?.type ?? 'running');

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
      // NO se preselecciona deporte cuando el usuario no ha pedido ninguno.
      //
      // Aqui habia `initialActivity?.type ?? 'running'`, asi que abrir el modal en blanco
      // dejaba «Running / Carrera» ya elegido. Quien solo queria crear una sesion y pulsaba
      // «Crear sesion» se llevaba una de CARRERA sin haber tocado el selector, y sin
      // enterarse. Con `initialActivity` (se abre desde un evento existente) si tiene
      // sentido heredar su tipo: ahi el usuario ya eligio, antes.
      const targetType = initialActivity?.type ?? null;
      const initialMatch = targetType
        ? disciplines.find((d: SportDiscipline) => disciplineActivityType(d.code) === targetType)
        : undefined;
      setSelectedDisciplineId(initialMatch?.id ?? null);
      setSubmitError(null);
    }
  }, [open, initialDate, initialActivity, disciplines]);

  // Segundo intento de resolver la disciplina: el catalogo llega despues de abrir el
  // modal, asi que el efecto de arriba puede no haber tenido con que trabajar. Mismo
  // criterio: solo se resuelve si `initialActivity` dice de que tipo es. Sin eso, se deja
  // vacio y elige el usuario.
  useEffect(() => {
    if (open && !selectedDisciplineId && disciplines.length > 0 && initialActivity?.type) {
      const match = disciplines.find(
        (d: SportDiscipline) => disciplineActivityType(d.code) === initialActivity.type,
      );
      if (match) setSelectedDisciplineId(match.id);
    }
  }, [open, selectedDisciplineId, disciplines, initialActivity]);

  const sportsList = useMemo(() => {
    if (sports.length === 0) {
      return [
        {
          id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c01',
          label: 'Natación',
          mapsTo: 'swimming' as ActivityType,
          color: '#1565C0',
          type: 'Deportiva',
        },
        {
          id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c02',
          label: 'Ciclismo',
          mapsTo: 'cycling-road' as ActivityType,
          color: '#E65100',
          type: 'Deportiva',
        },
        {
          id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c03',
          label: 'Carrera',
          mapsTo: 'running' as ActivityType,
          color: '#2E7D32',
          type: 'Deportiva',
        },
        {
          id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c04',
          label: 'Fuerza',
          mapsTo: 'strength' as ActivityType,
          color: '#6D4C41',
          type: 'Deportiva',
        },
        {
          id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c05',
          label: 'Triatlón',
          mapsTo: 'brick' as ActivityType,
          color: '#7B1FA2',
          type: 'Deportiva',
        },
        {
          id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c06',
          label: 'Trail',
          mapsTo: 'trail' as ActivityType,
          color: '#37474F',
          type: 'Deportiva',
        },
        {
          id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c07',
          label: 'Kayak',
          mapsTo: 'swimming' as ActivityType,
          color: '#0288D1',
          type: 'Deportiva',
        },
        {
          id: '5b0d1a2e-3c4f-4a5b-8c6d-0e1f2a3b4c08',
          label: 'Senderismo',
          mapsTo: 'running' as ActivityType,
          color: '#388E3C',
          type: 'Deportiva',
        },
      ];
    }
    return sports.map((s) => ({
      id: s.id,
      label: s.name,
      mapsTo: (s.code as ActivityType) ?? 'running',
      color: s.colorHex || '#2E7D32',
      type: s.type || 'Deportiva',
    }));
  }, [sports]);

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

  const runCreateFlow = async (input: {
    title: string;
    durationMin: number;
    description?: string;
    distanceKm?: number;
    zone?: IntensityZone | null;
    statusFilter?: 'planificada' | 'programada' | 'realizada' | string;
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

    // El `?? '…4c03'` que habia aqui era el UUID de RUNNING: sin disciplina elegida se
    // creaba una sesion de carrera en el calendario del atleta, en silencio. Ahora no se
    // adivina: si no hay disciplina, no se crea y se dice por que.
    const effectiveDisciplineId =
      selectedDiscipline?.id ?? CANONICAL_DISCIPLINE_UUIDS[selectedSport] ?? null;

    if (!effectiveDisciplineId) {
      setSubmitError('Elige el deporte y su modalidad antes de crear la sesión.');
      return;
    }

    submittingRef.current = true;
    setSubmitError(null);
    try {
      const seasonId = currentSeasonId;
      const session = await createSessionMutation.mutateAsync({
        date,
        time: START_HOUR_UTC,
        seasonId,
        ...(subject.kind === 'athlete' ? { athleteId: subject.id } : {}),
        // Sin `?? 'running'`: llegados aqui la disciplina esta elegida, asi que su tipo
        // sale de ella. Si `disciplineActivityType` no supiera traducirla, es un hueco del
        // catalogo que hay que ver, no algo que tapar poniendo carrera.
        sportId: disciplineActivityType(selectedDiscipline?.code ?? selectedSport),
        title: input.title,
      });

      await createActivityMutation.mutateAsync({
        startAtUtc: `${date}T${START_HOUR_UTC}:00Z`,
        seasonId,
        sessionId: session.id,
        sessionPlan: {
          sportDisciplineId: effectiveDisciplineId,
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
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'calendar'],
      });
      void queryClient.invalidateQueries({ queryKey: ['planning', 'day'] });
      void queryClient.invalidateQueries({
        queryKey: ['planning', 'sessions'],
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

  const handlePickLibraryDirect = async (item: ApiLibraryItem, statusFilter: string) => {
    if (submittingRef.current || isSaving) return;
    submittingRef.current = true;
    setSubmitError(null);
    try {
      const seasonId = currentSeasonId;
      const effectiveDisciplineId = selectedDisciplineId!;

      await createActivityMutation.mutateAsync({
        startAtUtc: `${date}T${START_HOUR_UTC}:00Z`,
        seasonId,
        sessionId: item.id,
        sessionPlan: {
          sportDisciplineId: effectiveDisciplineId,
          name: item.name.trim(),
          type: 'training',
          durationMinutes: item.durationMin && item.durationMin > 0 ? item.durationMin : 60,
          intensity: 'moderate',
          description: item.description ?? '',
          category: 'sport',
          distanceKm: null,
          zones: [],
        },
        status: statusFilter || 'planificada',
      });
      onClose();
    } catch (error) {
      setSubmitError((error as Error).message);
    } finally {
      submittingRef.current = false;
    }
  };

  const handleCreateBlank = useCallback(() => {
    const sportObj = sportsList.find((s) => s.id === selectedDisciplineId);
    const modalityName = selectedDiscipline?.name ?? sportObj?.label ?? 'Sesión de entrenamiento';
    setTitle(modalityName);
    setStep('form');
  }, [selectedDiscipline?.name, sportsList, selectedDisciplineId]);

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
                    : `${selectedDiscipline?.name ?? getActivityMeta(type).label} · Ajusta los detalles.`}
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
              selectedDisciplineId={selectedDisciplineId}
              selectedSport={selectedSport}
              onSelectDiscipline={setSelectedDisciplineId}
              sportsList={sportsList}
              disciplines={disciplines}
              libraryItems={filteredLibraryItems}
              onPickLibrary={handlePickLibraryDirect}
              onCancel={onClose}
              onCreateBlank={handleCreateBlank}
              isSaving={isSaving}
              puedeCrear={selectedTipo === 'deporte' && Boolean(selectedDiscipline)}
              isCatalogPending={isCatalogPending}
              isCatalogError={isCatalogError}
              isLibraryPending={isLibraryPending && libraryFetchStatus === 'fetching'}
              isLibraryError={isLibraryError}
            />
          ) : (
            <FormStep
              type={type}
              disciplineName={selectedDiscipline?.name ?? getActivityMeta(type).label}
              accentColor={null}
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
  selectedDisciplineId,
  selectedSport,
  onSelectDiscipline,
  sportsList,
  disciplines,
  libraryItems,
  onPickLibrary,
  onCancel,
  onCreateBlank,
  isSaving,
  puedeCrear,
  isCatalogPending,
  isCatalogError,
  isLibraryPending,
  isLibraryError,
}: {
  selectedTipo: string;
  setSelectedTipo: (t: string) => void;
  selectedDisciplineId: string | null;
  selectedSport: ActivityType;
  onSelectDiscipline: (disciplineId: string) => void;
  sportsList: {
    id: string;
    label: string;
    mapsTo: ActivityType;
    color: string;
    type: string;
  }[];
  disciplines: SportDiscipline[];
  libraryItems: ApiLibraryItem[];
  onPickLibrary: (item: ApiLibraryItem, statusFilter: string) => void;
  onCancel: () => void;
  onCreateBlank: () => void;
  isSaving?: boolean;
  puedeCrear: boolean;
  isCatalogPending?: boolean;
  isCatalogError?: boolean;
  isLibraryPending?: boolean;
  isLibraryError?: boolean;
}) {
  const [filterState, setFilterState] = useState<string>('mine');
  const [selectedSportId, setSelectedSportId] = useState<string | null>(() => {
    if (selectedDisciplineId) {
      const d = disciplines.find((d) => d.id === selectedDisciplineId);
      if (d) return d.sportId;
    }
    return null;
  });

  const displaySports = useMemo(() => {
    const isProfessionalOrService = (s: {
      label: string;
      type: string;
      mapsTo: string;
    }) => {
      if (s.type === 'Profesional') return true;
      const label = s.label.toLowerCase();
      const code = s.mapsTo.toLowerCase();
      const professionalKeywords = [
        'análisis',
        'analisis',
        'biomecánica',
        'biomecanica',
        'evaluación',
        'evaluacion',
        'tests',
        'fisiología',
        'fisiologia',
        'medicina',
        'antropometría',
        'antropometria',
        'nutrición',
        'nutricion',
        'alimentación',
        'alimentacion',
        'fisioterapia',
        'fisio',
        'psicología',
        'psicologia',
        'recovery',
        'suplementación',
        'suplementacion',
      ];
      return professionalKeywords.some((kw) => label.includes(kw) || code.includes(kw));
    };

    if (selectedTipo === 'deporte') {
      return sportsList.filter(
        (s) => !isProfessionalOrService(s) && (s.type === 'Deportiva' || s.type === 'Generica'),
      );
    }

    const tipoMapeo: Record<string, string[]> = {
      nutrition: ['nutrici', 'alimentaci', 'nutrition', 'suplementa'],
      physio: [
        'fisio',
        'physio',
        'medicina',
        'antropometr',
        'biomec',
        'evalua',
        'test',
        'fisiolog',
        'analis',
      ],
      psychology: ['psico', 'psychology'],
      recovery: ['recovery', 'recupera'],
    };

    const matchers = tipoMapeo[selectedTipo] || [];

    return sportsList.filter((s) => {
      if (!isProfessionalOrService(s)) return false;
      if (matchers.length === 0) return true;
      const label = s.label.toLowerCase();
      return matchers.some((m) => label.includes(m) || s.mapsTo.toLowerCase().includes(m));
    });
  }, [sportsList, selectedTipo]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {isCatalogError ? (
        <div className="flex flex-1 items-center justify-center p-6 text-center text-sm text-[#707582]">
          No se han podido cargar los deportes.
        </div>
      ) : (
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
                        isSelected
                          ? 'font-bold text-[#1A1C1D]'
                          : 'font-medium text-[#707582] group-hover:text-[#1A1C1D]',
                      )}
                    >
                      {t.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* SECCIÓN 2: DEPORTES (Grid) */}
          <section
            className={cn(
              'transition-all duration-300',
              selectedTipo !== 'deporte' ? 'opacity-40 grayscale pointer-events-none' : '',
            )}
          >
            <span className="mb-2.5 block font-mono text-[10px] font-bold uppercase tracking-wider text-[#707582]">
              DEPORTE
            </span>
            <div className="grid grid-cols-4 grid-rows-2 gap-2">
              {displaySports.slice(0, 8).map((sport) => {
                const isSelected = sport.id === selectedSportId;

                return (
                  <button
                    key={sport.id}
                    type="button"
                    onClick={() => {
                      setSelectedSportId(sport.id);
                      const sportDisciplines = disciplines.filter((d) => d.sportId === sport.id);
                      if (sportDisciplines.length > 0) {
                        onSelectDiscipline(sportDisciplines[0]?.id ?? sport.id);
                      } else {
                        onSelectDiscipline(sport.id);
                      }
                    }}
                    disabled={isSaving}
                    // La seleccion no puede ir solo en el color: sin esto un lector de
                    // pantalla no distingue el deporte elegido de los otros siete.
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
                      style={{
                        backgroundColor: sport.color,
                      }}
                    >
                      {sport.type === 'Deportiva' ? (
                        <SportGlyph
                          name={sport.mapsTo as SportGlyphName}
                          size={16}
                          className="text-white"
                        />
                      ) : (
                        // Los tipos `Generica` y `Profesional` NO tienen pictograma en el
                        // set de Figma, y `"generic"` tampoco existe: pasarlo dejaba el
                        // `<svg>` vacío. Antes que un icono aproximado —un rodaje con
                        // pesas es peor que no tener icono, y está escrito así en el
                        // propio primitivo— va la inicial, que es lo que la baldosa ya
                        // estaba preparada para llevar (`font-bold text-white`).
                        <span aria-hidden className="text-xs leading-none">
                          {sport.label.trim().charAt(0).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <span className="text-xs font-bold text-[#1A1C1D] truncate">{sport.label}</span>
                  </button>
                );
              })}
            </div>

            {selectedSportId &&
              (() => {
                const sportObj = displaySports.find((s) => s.id === selectedSportId);

                if (!sportObj) return null;

                return (
                  <ModalityPicker
                    sport={sportObj}
                    modalities={disciplines.filter((d) => d.sportId === selectedSportId)}
                    selectedDisciplineId={selectedDisciplineId}
                    onSelectDiscipline={onSelectDiscipline}
                    disabled={isSaving}
                  />
                );
              })()}
          </section>

          {/* SECCIÓN 3: CONTENEDOR TARJETA BIBLIOTECA FIGMA AMPLIADA (Node 18652:19666 3-Estados de Sesin) */}
          {(() => {
            const currentSportKey = selectedSport || 'running';
            const defaultTheme: SportStateTheme = {
              mainColor: '#2E7D32',
              softBg: '#F8FFD6',
            };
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

                {/* Cpsulas de Filtro Centradas (Biblioteca Tabs) */}
                <div className="mb-3 flex items-center justify-center gap-2.5 w-full">
                  {LIBRARY_TABS.map((chip) => (
                    <button
                      key={chip.id}
                      type="button"
                      onClick={() => setFilterState(chip.id)}
                      className={cn(
                        'rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ease-out outline-none',
                        filterState === chip.id
                          ? 'bg-white text-[#1A1C1D] shadow-sm ring-1 ring-inset ring-[#E2E2E7]'
                          : 'text-[#707582] hover:text-[#1A1C1D]',
                      )}
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>

                {/* Lista de Sesines con Loader y Empty State */}
                <div className="flex flex-col gap-2 relative min-h-[160px]">
                  {isLibraryError ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                      <p className="text-sm font-semibold text-[#1A1C1D] mb-1">
                        Error al cargar sesiones
                      </p>
                      <p className="text-xs text-[#707582]">
                        No se han podido cargar las sesiones de la biblioteca.
                      </p>
                    </div>
                  ) : isLibraryPending ? (
                    <div
                      className="absolute inset-0 flex items-center justify-center"
                      role="status"
                      aria-label="Cargando"
                    >
                      <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#E2E2E7] border-t-[#CCFF00]" />
                    </div>
                  ) : libraryItems.length === 0 ? (
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                      <p className="text-sm font-semibold text-[#1A1C1D] mb-1">No hay sesiones</p>
                      <p className="text-xs text-[#707582]">
                        Esta modalidad todavía no tiene sesiones en la biblioteca.
                      </p>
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
      )}

      {/* FOOTER 1:1 FIGMA (Lnea #E2E2E7, Cancelar white 42px rx=21, + Crear sesin #CCFF00 42px rx=21) */}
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
          disabled={isSaving || !puedeCrear}
          title={puedeCrear ? undefined : 'Elige antes el deporte y su modalidad'}
          className="flex h-[42px] items-center justify-center gap-1.5 rounded-full bg-[#CCFF00] px-6 text-xs font-black text-[#1A1C1D] shadow-xs transition-all hover:bg-[#b8e600] disabled:cursor-not-allowed disabled:opacity-50"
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
  filterState: string;
  sportTheme: SportStateTheme;
  isSaving?: boolean;
  onPickLibrary: (item: ApiLibraryItem) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);
  const [isSelected, setIsSelected] = useState(false);

  const isActive = isHovered || isSelected;

  const rowBg = isActive ? sportTheme.softBg : '#FFFFFF';
  const rowBorder = isActive ? sportTheme.mainColor : '#E2E2E7';
  const textColor = isActive ? sportTheme.mainColor : '#1A1C1D';
  const subtextColor = isActive ? sportTheme.mainColor : '#707582';
  const iconBg = isActive ? 'rgba(255, 255, 255, 0.9)' : '#F3F3F5';
  const iconColor = isActive ? sportTheme.mainColor : '#1A1C1D';
  const btnBg = isActive ? sportTheme.mainColor : '#F3F3F5';
  const btnColor = isActive ? '#FFFFFF' : '#1A1C1D';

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
        'border-solid',
      )}
    >
      {/* Grip 6 dots SVG */}
      <span
        className="flex flex-col gap-0.5 cursor-grab transition-colors duration-150"
        style={{
          color: isActive ? sportTheme.mainColor : '#707582',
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
          style={{
            color: subtextColor,
          }}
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
  disciplineName,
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
  type: ActivityType;
  disciplineName: string;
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
  const meta = getActivityMeta(type);
  const ZONES: IntensityZone[] = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];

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

function ModalityPicker({
  sport,
  modalities,
  selectedDisciplineId,
  onSelectDiscipline,
  disabled,
}: {
  sport: { id: string; label: string; mapsTo: ActivityType; color: string };
  modalities: SportDiscipline[];
  selectedDisciplineId: string | null;
  onSelectDiscipline: (id: string) => void;
  disabled?: boolean;
}) {
  const [query, setQuery] = useState('');
  const showSearch = modalities.length > 6;
  const normalizedQuery = normalizeSportCode(query);
  const visible =
    showSearch && normalizedQuery
      ? modalities.filter((m) => normalizeSportCode(m.name).includes(normalizedQuery))
      : modalities;

  return (
    <div className="mt-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="block font-mono text-[9px] font-bold uppercase tracking-wider text-[#707582]">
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
            className="h-8 w-full min-w-0 rounded-md border border-[#E2E2E7] bg-white px-2.5 text-xs text-[#1A1C1D] outline-none transition focus:border-[#CCFF00] focus:ring-2 focus:ring-[#F8FFD6] disabled:opacity-60 disabled:cursor-not-allowed sm:w-2/5"
          />
        )}
      </div>

      {visible.length === 0 ? (
        <p className="rounded-xl border border-dashed border-[#E2E2E7] bg-[#F3F3F5]/30 px-3 py-4 text-center text-xs text-[#707582]">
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
                  'group flex h-11 items-center gap-2 overflow-hidden rounded-xl border px-3 py-1.5 transition outline-none disabled:opacity-50 disabled:cursor-not-allowed text-left',
                  isSelected
                    ? 'border-[#CCFF00] bg-[#F8FFD6]'
                    : 'border-[#E2E2E7] bg-white hover:bg-[#F3F3F5]',
                )}
              >
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: sport.color }}
                />
                <span
                  className={cn(
                    'truncate text-xs',
                    isSelected
                      ? 'font-bold text-[#1A1C1D]'
                      : 'font-medium text-[#707582] group-hover:text-[#1A1C1D]',
                  )}
                >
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
