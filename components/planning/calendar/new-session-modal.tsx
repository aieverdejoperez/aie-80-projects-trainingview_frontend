'use client';

// R011 Calendar — modal de creación rápida (Radix Dialog: focus-trap + Escape automáticos).
// Estructura: 1) Header título · 2) DEPORTES (8 tarjetas con avatar circular + letra) ·
// 3) SALUD · TESTS · SUPLEMENTACIÓN (6 píldoras con bullet) · 4) BIBLIOTECA PERSONAL
// con tabs (Mis sesiones · Favoritas · Compartidas por coach · Plantillas SIKU) ·
// 5) Footer CTA "Ver biblioteca completa". Tras click en deporte/salud/biblioteca → step form.

import { Button } from '@/components/ui/button';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { ActivityType, CalendarSession, IntensityZone } from '@/lib/data/calendar-types';
import { getActivityMeta, isoDate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowLeft, ArrowRight, LayoutGrid, X } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';

interface NewSessionModalProps {
  open: boolean;
  initialDate?: string;
  initialActivity?: { type: ActivityType; label: string };
  onClose: () => void;
}

type LibrarySource = 'mine' | 'favorite' | 'coach' | 'siku';
type ModalStep = 'browse' | 'form';

interface SportDef {
  id: string;
  label: string;
  letter: string;
  color: string;
  mapsTo: ActivityType;
}

const SPORTS: ReadonlyArray<SportDef> = [
  { id: 'swimming', label: 'Natación', letter: 'N', color: 'oklch(0.62 0.16 240)', mapsTo: 'swimming' },
  { id: 'cycling', label: 'Ciclismo', letter: 'C', color: 'oklch(0.72 0.17 55)', mapsTo: 'cycling' },
  { id: 'running', label: 'Carrera', letter: 'R', color: 'oklch(0.62 0.21 25)', mapsTo: 'running' },
  { id: 'strength', label: 'Fuerza', letter: 'F', color: 'oklch(0.58 0.22 295)', mapsTo: 'strength' },
  { id: 'triathlon', label: 'Triatlón', letter: 'T', color: 'oklch(0.66 0.13 200)', mapsTo: 'brick' },
  { id: 'trail', label: 'Trail', letter: 'L', color: 'oklch(0.45 0.07 60)', mapsTo: 'running' },
  { id: 'kayak', label: 'Kayak', letter: 'K', color: 'oklch(0.55 0.12 195)', mapsTo: 'swimming' },
  { id: 'hiking', label: 'Senderismo', letter: 'S', color: 'oklch(0.62 0.15 145)', mapsTo: 'mobility' },
];

interface HealthDef {
  id: string;
  label: string;
  color: string;
  mapsTo: ActivityType;
}

const HEALTH_ITEMS: ReadonlyArray<HealthDef> = [
  { id: 'physio', label: 'Fisioterapia', color: 'oklch(0.62 0.21 25)', mapsTo: 'physio' },
  { id: 'recovery', label: 'Recovery', color: 'oklch(0.66 0.13 200)', mapsTo: 'recovery' },
  { id: 'test', label: 'Test fisiológico', color: 'oklch(0.58 0.22 295)', mapsTo: 'rest' },
  { id: 'blood', label: 'Análisis sangre', color: 'oklch(0.62 0.21 25)', mapsTo: 'rest' },
  { id: 'nutrition', label: 'Sesión nutrición', color: 'oklch(0.62 0.15 145)', mapsTo: 'nutrition' },
  { id: 'supplement', label: 'Suplementación', color: 'oklch(0.72 0.17 55)', mapsTo: 'nutrition' },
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
    title: 'Tempo 40\'',
    type: 'running',
    source: 'favorite',
    durationMin: 45,
    distanceKm: 9,
    zone: 'Z3',
    description: '10\' wu · 25\' tempo · 10\' cd',
    metaShort: 'Carrera · 45 min · Z3',
  },
  {
    id: 'lib-fav-2',
    title: 'Sweet Spot 3×15\'',
    type: 'cycling',
    source: 'favorite',
    durationMin: 80,
    distanceKm: 32,
    zone: 'Z3',
    description: '3×15\' SST · 5\' rec',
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
    title: 'Auto · Umbral 4×8\'',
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
    () => LIBRARY.filter((l) => l.source === activeTab),
    [activeTab],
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
                <Dialog.Title className="font-[family-name:var(--font-display)] text-[19px] font-bold leading-tight tracking-[-0.01em] text-[color:var(--color-text-strong)]">
                  {step === 'browse' ? 'Nueva sesión' : 'Configurar sesión'}
                </Dialog.Title>
                <Dialog.Description className="mt-0.5 text-[12.5px] text-[color:var(--color-text-muted)]">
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
  onPickSport: (s: SportDef) => void;
  onPickHealth: (h: HealthDef) => void;
  onPickLibrary: (l: LibraryItem) => void;
  dateForCatalog: string;
}

function BrowseStep({
  activeTab,
  setActiveTab,
  tabItems,
  onPickSport,
  onPickHealth,
  onPickLibrary,
  dateForCatalog,
}: BrowseStepProps) {
  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-6 pb-4">
        {/* DEPORTES */}
        <section>
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <SectionLabel count={SPORTS.length}>Deportes</SectionLabel>
            <Link
              href={{
                pathname: '/planning/actividades',
                query: { date: dateForCatalog, from: 'calendar' },
              }}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-semibold text-[color:var(--color-primary)] transition outline-none hover:bg-[color:var(--color-primary-soft)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            >
              <LayoutGrid size={11} strokeWidth={2.25} />
              Ver todas las actividades
              <ArrowRight size={11} strokeWidth={2.25} />
            </Link>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {SPORTS.map((sport) => (
              <button
                key={sport.id}
                type="button"
                onClick={() => onPickSport(sport)}
                className="group flex flex-col items-center gap-1.5 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-3.5 transition outline-none hover:-translate-y-0.5 hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] hover:shadow-[var(--shadow-sm)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
              >
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[13px] font-bold text-white"
                  style={{ background: sport.color }}
                  aria-hidden
                >
                  {sport.letter}
                </span>
                <span className="text-[12.5px] font-medium text-[color:var(--color-text-strong)]">
                  {sport.label}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* SALUD · TESTS · SUPLEMENTACIÓN */}
        <section className="border-t border-[color:var(--color-border-soft)] pt-4">
          <SectionLabel count={HEALTH_ITEMS.length}>
            Salud · Tests · Suplementación
          </SectionLabel>
          <div className="flex flex-wrap gap-1.5">
            {HEALTH_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onPickHealth(item)}
                className="flex h-8 items-center gap-2 rounded-full border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] pl-2 pr-3 text-[12px] font-medium text-[color:var(--color-text-strong)] transition outline-none hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ background: item.color }}
                  aria-hidden
                />
                {item.label}
              </button>
            ))}
          </div>
        </section>

        {/* BIBLIOTECA PERSONAL */}
        <section className="border-t border-[color:var(--color-border-soft)] pt-4">
          <SectionLabel>Biblioteca personal</SectionLabel>
          <div
            role="tablist"
            aria-label="Origen de plantillas"
            className="-mx-1 mb-1 flex flex-wrap items-center gap-0.5"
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
                    'rounded-md px-2.5 py-1.5 text-[12px] font-medium transition outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                    active
                      ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]'
                      : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]',
                  )}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {tabItems.length === 0 ? (
            <div className="flex min-h-[100px] items-center justify-center rounded-lg border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 p-4 text-center text-[12px] text-[color:var(--color-text-muted)]">
              Sin sesiones en este origen.
            </div>
          ) : (
            <ul className="flex flex-col">
              {tabItems.map((item) => (
                <LibraryRow key={item.id} item={item} onPick={onPickLibrary} />
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Footer */}
      <footer className="border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 px-6 py-3">
        <button
          type="button"
          className="flex w-full items-center justify-center gap-1.5 rounded-md py-1.5 text-[12.5px] font-semibold text-[color:var(--color-primary)] transition hover:bg-[color:var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          Ver biblioteca completa
          <ArrowRight size={13} strokeWidth={2} />
        </button>
      </footer>
    </div>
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
          <span className="truncate text-[13px] font-semibold text-[color:var(--color-text-strong)]">
            {item.title}
          </span>
          <span className="truncate text-[11.5px] text-[color:var(--color-text-muted)]">
            {item.metaShort}
          </span>
        </div>
        <span className="flex shrink-0 items-center gap-1 pr-1 text-[12px] font-semibold text-[color:var(--color-primary)] transition group-hover:gap-1.5">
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
          <meta.icon size={14} strokeWidth={2} style={{ color: meta.color }} />
          <span className="text-[12.5px] font-semibold" style={{ color: meta.color }}>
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
            className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13.5px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <FieldLabel>Fecha</FieldLabel>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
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
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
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
              className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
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
                    'flex-1 rounded-[5px] px-1 py-1 font-mono text-[11px] font-semibold transition outline-none',
                    zone === z
                      ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]'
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
            className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] resize-none"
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
      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
        {children}
      </span>
      {count !== undefined && (
        <span className="font-mono text-[10.5px] font-semibold text-[color:var(--color-text-faint)]">
          ({count})
        </span>
      )}
    </div>
  );
}

function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
      {children}
    </span>
  );
}
