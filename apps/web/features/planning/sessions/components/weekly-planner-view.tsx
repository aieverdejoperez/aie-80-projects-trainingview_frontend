// figma-frame: https://www.figma.com/design/YYxnM1ZL3VM9VXW3c0NPYj/TrainingView?node-id=18308-12948
// weekly-planner-view.tsx — Planificador Semanal / Mensual 1:1 Figma (Micro-Animaciones Premium + Drag & Drop Interactivo + Reordenación de Tarjetas entre Días)

'use client';

import { NewSessionModal } from '@/components/planning/calendar/new-session-modal';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { defaultSportColor } from '@/shared/sports-catalog';
import { Button, SportGlyph } from '@/shared/ui';
import {
  Bell,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  Columns3,
  Layers,
  Moon,
  Plus,
  X,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import { SeasonSelector } from '../../seasons/components/season-selector';
import type { WeeklyPlannerViewProps } from './weekly-planner-view-props';

const WEEKDAY_LABELS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
const WEEKDAY_SHORT = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

// ─── Sport color / glyph mapping ──────────────────────────────────────────────
function getSportGlyph(sportId: string) {
  const normalized = (sportId ?? '').toLowerCase().trim();
  const map: Record<string, string> = {
    swimming: 'swimming',
    natacion: 'swimming',
    running: 'running',
    carrera: 'running',
    cycling: 'cycling',
    ciclismo: 'cycling',
    'cycling-road': 'cycling',
    strength: 'strength',
    fuerza: 'strength',
    trail: 'trail',
    triathlon: 'triathlon',
    triatlon: 'triathlon',
    brick: 'triathlon',
    kayak: 'kayak',
  };
  return map[normalized] ?? 'running';
}

function getSportColor(sportId: string): string {
  return defaultSportColor(sportId);
}

// ─── Sub-components ────────────────────────────────────────────────────────────

function TssLabel({ tss }: { tss?: number }) {
  if (!tss)
    return <span className="text-2xs font-medium text-[color:var(--color-text-faint)]">—</span>;
  return (
    <span className="rounded-full bg-[color:var(--color-surface)] px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)] shadow-2xs transition-transform hover:scale-105">
      {tss} TSS
    </span>
  );
}

function SessionCard({
  session,
  isSelected,
  onSelect,
}: {
  session: WeeklyPlannerViewProps['sessions'][number];
  isSelected: boolean;
  onSelect: () => void;
}) {
  const sportColor = getSportColor(session.sportId ?? 'running');

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData(
          'application/json',
          JSON.stringify({ type: 'move-session', session }),
        );
        e.dataTransfer.effectAllowed = 'move';
      }}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect();
      }}
      className={cn(
        'group flex w-full cursor-grab active:cursor-grabbing flex-col gap-1.5 rounded-[10px] border p-2 text-left transition-all duration-200 ease-out transform active:scale-[0.98]',
        isSelected
          ? 'border-[color:var(--color-border-strong)] bg-[color:var(--color-surface)] shadow-[0_6px_20px_rgba(0,0,0,0.13),0_2px_6px_rgba(0,0,0,0.07)] scale-[1.02] -translate-y-0.5'
          : 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] hover:-translate-y-0.5 hover:shadow-xs',
      )}
    >
      {/* Top row: badge + title + drag handle */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="flex size-[38px] shrink-0 items-center justify-center rounded-[10px] text-white shadow-2xs transition-transform group-hover:scale-110"
            style={{ backgroundColor: sportColor }}
          >
            <SportGlyph
              name={getSportGlyph(session.sportId ?? 'running') as never}
              size={20}
              className="text-white"
            />
          </span>
          <span className="truncate text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)] group-hover:text-[color:var(--color-primary-dark)]">
            {session.title}
          </span>
        </div>
        {/* Grip handle 6 dots */}
        <span className="shrink-0 opacity-30 group-hover:opacity-80 transition-opacity">
          <svg width="8" height="12" viewBox="0 0 8 12" fill="none">
            <circle
              cx="2"
              cy="2"
              r="1"
              fill="currentColor"
              className="text-[color:var(--color-text-strong)]"
            />
            <circle
              cx="6"
              cy="2"
              r="1"
              fill="currentColor"
              className="text-[color:var(--color-text-strong)]"
            />
            <circle
              cx="2"
              cy="6"
              r="1"
              fill="currentColor"
              className="text-[color:var(--color-text-strong)]"
            />
            <circle
              cx="6"
              cy="6"
              r="1"
              fill="currentColor"
              className="text-[color:var(--color-text-strong)]"
            />
            <circle
              cx="2"
              cy="10"
              r="1"
              fill="currentColor"
              className="text-[color:var(--color-text-strong)]"
            />
            <circle
              cx="6"
              cy="10"
              r="1"
              fill="currentColor"
              className="text-[color:var(--color-text-strong)]"
            />
          </svg>
        </span>
      </div>
      {/* Bottom row: detail */}
      <span className="truncate text-xs font-semibold text-[color:var(--color-text-muted)]">
        {session.detail}
      </span>
    </div>
  );
}

function DayColumn({
  dayLabel,
  dayNumber,
  dayIndex,
  isToday,
  tss,
  sessions,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  onMoveSession,
}: {
  dayLabel: string;
  dayNumber?: number;
  dayIndex: number;
  isToday?: boolean;
  tss?: number;
  sessions: WeeklyPlannerViewProps['sessions'];
  selectedSessionId?: string | null;
  onSelectSession?: (id: string) => void;
  onCreateSession?: (
    item?: WeeklyPlannerViewProps['libraryItems'] extends (infer U)[] ? U : never,
    dayIndex?: number,
  ) => void;
  onMoveSession?: (sessionId: string, targetDayIndex: number) => void;
}) {
  const [isDragOver, setIsDragOver] = useState(false);
  const isRest = sessions.length === 0 && !tss;

  return (
    <div
      className={cn(
        'flex min-w-0 flex-1 flex-col gap-2 rounded-[14px] border p-2.5 transition-all duration-200 ease-out',
        isDragOver
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] ring-2 ring-[color:var(--color-primary)]/50 scale-[1.02] shadow-lg'
          : isToday
            ? 'border-2 border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]/50 shadow-sm'
            : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] hover:border-[color:var(--color-border-strong)]',
      )}
      onDragOver={(e) => {
        e.preventDefault();
        if (!isDragOver) setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const raw = e.dataTransfer.getData('application/json');
        if (raw) {
          try {
            const payload = JSON.parse(raw);
            if (payload.type === 'move-session' && payload.session?.id) {
              onMoveSession?.(payload.session.id, dayIndex);
            } else if (payload.type === 'library-item' && payload.item) {
              onCreateSession?.(payload.item, dayIndex);
            } else {
              onCreateSession?.(payload, dayIndex);
            }
          } catch {
            onCreateSession?.(undefined, dayIndex);
          }
        } else {
          onCreateSession?.(undefined, dayIndex);
        }
      }}
    >
      {/* Day header */}
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-black uppercase tracking-wider text-[color:var(--color-text-strong)]">
            {dayLabel}
          </span>
          {isToday ? (
            <span className="flex size-[22px] items-center justify-center rounded-full bg-[color:var(--color-primary)] text-xs font-black text-[color:var(--color-on-primary)] shadow-2xs animate-pulse">
              {dayNumber ?? '20'}
            </span>
          ) : (
            <span className="text-xs font-black text-[color:var(--color-text-strong)]">
              {dayNumber ?? '—'}
            </span>
          )}
        </div>
        <TssLabel tss={tss} />
      </div>

      {isToday && <div className="h-px w-full bg-[color:var(--color-primary)]" />}

      {/* Sessions list */}
      {sessions.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {sessions.map((s) => (
            <SessionCard
              key={s.id}
              session={s}
              isSelected={s.id === selectedSessionId}
              onSelect={() => onSelectSession?.(s.id)}
            />
          ))}
        </div>
      )}

      {/* Rest day card */}
      {isRest && !isDragOver && (
        <div className="flex flex-col items-center justify-center gap-1.5 rounded-[12px] border-2 border-dashed border-[color:var(--color-border)] py-4 text-center transition-colors">
          <Moon size={16} strokeWidth={1.5} className="text-[color:var(--color-text-muted)]" />
          <span className="text-2xs font-bold text-[color:var(--color-text-muted)]">Descanso</span>
        </div>
      )}

      {/* Drop zone button — Clean 1:1 match with user screenshot */}
      <Button
        variant="ghost"
        eventId="planning.session.create"
        onClick={() => onCreateSession?.(undefined, dayIndex)}
        className={cn(
          'group/drop mt-auto flex min-h-[110px] flex-1 w-full cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[12px] border-2 border-dashed transition-all duration-200 text-xs',
          isDragOver
            ? 'border-[color:var(--color-primary)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] font-bold shadow-2xs'
            : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-border-strong)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface)]',
        )}
      >
        <div className="flex items-center gap-1.5">
          <Plus size={16} strokeWidth={2} />
          {isDragOver ? (
            <span className="text-xs font-bold">Mover a este día</span>
          ) : (
            <>
              <span className="text-xs font-bold group-hover/drop:hidden">Soltar</span>
              <span className="text-xs font-bold hidden group-hover/drop:inline">Añadir</span>
            </>
          )}
        </div>
      </Button>
    </div>
  );
}

// ─── MONTH GRID VIEW ─────────────────────────────────────────────────────────
function MonthPlannerGrid({
  sessions,
  todayIndex,
  onSelectSession,
  onCreateSession,
  onMoveSession,
}: {
  sessions: WeeklyPlannerViewProps['sessions'];
  todayIndex: number;
  onSelectSession?: (id: string) => void;
  onCreateSession?: (item?: never, dayIndex?: number) => void;
  onMoveSession?: (sessionId: string, targetDayIndex: number) => void;
}) {
  // 5 weeks x 7 days grid (35 cells)
  const days = Array.from({ length: 35 }, (_, i) => {
    const dayNum = (i % 31) + 1;
    const dayIdx = i % 7;
    const isToday = dayIdx === todayIndex && i < 7;
    const daySessions = sessions.filter((s) => s.dayIndex === dayIdx);
    return { cellIndex: i, dayNum, dayIdx, isToday, sessions: daySessions };
  });

  return (
    <div className="flex h-full w-full flex-col gap-2.5 overflow-hidden rounded-[16px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3.5 shadow-xs">
      {/* Day names header */}
      <div className="grid grid-cols-7 gap-2 pb-1.5 border-b border-[color:var(--color-border)] text-center">
        {WEEKDAY_LABELS.map((d) => (
          <span
            key={d}
            className="text-xs font-extrabold tracking-wider text-[color:var(--color-text-muted)]"
          >
            {d}
          </span>
        ))}
      </div>
      {/* 35 Cell Calendar Grid */}
      <div className="grid flex-1 grid-cols-7 grid-rows-5 gap-2 overflow-y-auto pr-0.5">
        {days.map((cell) => (
          <div
            key={cell.cellIndex}
            onClick={() => onCreateSession?.(undefined, cell.dayIdx)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const raw = e.dataTransfer.getData('application/json');
              if (raw) {
                try {
                  const payload = JSON.parse(raw);
                  if (payload.type === 'move-session' && payload.session?.id) {
                    onMoveSession?.(payload.session.id, cell.dayIdx);
                  } else if (payload.type === 'library-item' && payload.item) {
                    onCreateSession?.(payload.item, cell.dayIdx);
                  } else {
                    onCreateSession?.(payload, cell.dayIdx);
                  }
                } catch {
                  onCreateSession?.(undefined, cell.dayIdx);
                }
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onCreateSession?.(undefined, cell.dayIdx);
            }}
            className={cn(
              'group relative flex flex-col gap-1.5 rounded-[12px] border p-2 text-left transition-all duration-200 cursor-pointer min-h-[72px]',
              cell.isToday
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]/60 shadow-2xs'
                : 'border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-surface)]',
            )}
          >
            <div className="flex items-center justify-between">
              <span
                className={cn(
                  'text-xs font-extrabold',
                  cell.isToday
                    ? 'flex size-[22px] items-center justify-center rounded-full bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-2xs'
                    : 'text-[color:var(--color-text-strong)]',
                )}
              >
                {cell.dayNum}
              </span>
              <Plus
                size={12}
                className="opacity-0 group-hover:opacity-100 text-[color:var(--color-text-muted)] transition-opacity"
              />
            </div>

            {/* Clear, Spacious Session Cards in Month Cells */}
            <div className="flex flex-col gap-1.5 overflow-hidden">
              {cell.sessions.map((s) => (
                <div
                  key={s.id}
                  draggable={true}
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      'application/json',
                      JSON.stringify({ type: 'move-session', session: s }),
                    );
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectSession?.(s.id);
                  }}
                  className="group/item flex items-center gap-2 rounded-[8px] bg-[color:var(--color-surface)] border border-[color:var(--color-border)] p-1.5 transition-all duration-200 hover:border-[color:var(--color-primary)] hover:shadow-xs cursor-grab active:cursor-grabbing"
                >
                  <span
                    className="flex size-[26px] shrink-0 items-center justify-center rounded-[7px] text-white shadow-2xs transition-transform group-hover/item:scale-110"
                    style={{ backgroundColor: getSportColor(s.sportId ?? 'running') }}
                  >
                    <SportGlyph
                      name={getSportGlyph(s.sportId ?? 'running') as never}
                      size={14}
                      className="text-white"
                    />
                  </span>
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="truncate text-xs font-bold leading-tight text-[color:var(--color-text-strong)] group-hover/item:text-[color:var(--color-primary-dark)]">
                      {s.title}
                    </span>
                    {s.detail && (
                      <span className="truncate text-2xs font-medium text-[color:var(--color-text-muted)]">
                        {s.detail}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LibraryPanel({
  libraryItems,
  selectedSportId,
  onSelectSport,
  sportsList,
  onClose,
  onCreateSession,
}: {
  libraryItems: WeeklyPlannerViewProps['libraryItems'];
  selectedSportId: string;
  onSelectSport: (id: string) => void;
  sportsList: { id: string; label: string; sportId: string }[];
  onClose?: () => void;
  onCreateSession?: WeeklyPlannerViewProps['onCreateSession'];
}) {
  const dict = useDict(PLANNING_DICTIONARIES);
  const currentIndex = Math.max(
    0,
    sportsList.findIndex(
      (s) => s.id === selectedSportId || (selectedSportId === '' && s.sportId === 'swimming'),
    ),
  );
  const handlePrevSport = () => {
    if (sportsList.length === 0) return;
    const prev = (currentIndex - 1 + sportsList.length) % sportsList.length;
    if (sportsList[prev]) onSelectSport(sportsList[prev].id);
  };
  const handleNextSport = () => {
    if (sportsList.length === 0) return;
    const next = (currentIndex + 1) % sportsList.length;
    if (sportsList[next]) onSelectSport(sportsList[next].id);
  };

  return (
    <aside className="flex w-[340px] shrink-0 flex-col rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 gap-3.5 overflow-hidden shadow-md transition-all duration-300">
      {/* Header — 1:1 Figma Screenshot */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <Layers size={22} className="text-[color:var(--color-text-strong)]" />
          <span className="text-base font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            Biblioteca Sesiones
          </span>
        </div>
        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={onClose}
          className="flex size-[36px] items-center justify-center rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-border)] p-0 transition-all hover:rotate-90 duration-200"
        >
          <X size={18} strokeWidth={2} />
        </Button>
      </div>

      {/* 4 Sport Filter Cards — 1:1 Match with user image */}
      <div className="flex items-center gap-1.5 w-full">
        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={handlePrevSport}
          className="text-[color:var(--color-text-muted)] shrink-0 hover:text-[color:var(--color-text-strong)] p-1 h-auto transition-transform active:scale-90"
        >
          <ChevronLeft size={18} />
        </Button>

        <div className="grid grid-cols-4 gap-2 flex-1">
          {sportsList.map((sport) => {
            const isActive =
              sport.id === selectedSportId ||
              (selectedSportId === '' && sport.sportId === 'swimming');
            const sportColor = getSportColor(sport.sportId);
            return (
              <Button
                key={sport.id}
                variant="ghost"
                eventId="planning.session.create"
                onClick={() => onSelectSport(sport.id)}
                style={isActive ? { backgroundColor: sportColor } : undefined}
                className={cn(
                  'flex flex-col items-center justify-between gap-1.5 rounded-[18px] py-3.5 px-1 transition-all duration-200 active:scale-95 text-center h-[84px] w-full border-0',
                  isActive
                    ? 'text-white shadow-sm'
                    : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-border)]/50 hover:text-[color:var(--color-text-strong)]',
                )}
              >
                <SportGlyph
                  name={getSportGlyph(sport.sportId) as never}
                  size={26}
                  className={isActive ? 'text-white' : 'text-[color:var(--color-text-strong)]'}
                />
                <span
                  className={cn(
                    'text-xs font-bold leading-none truncate w-full text-center',
                    isActive ? 'text-white' : 'text-[color:var(--color-text-muted)]',
                  )}
                >
                  {sport.label}
                </span>
              </Button>
            );
          })}
        </div>

        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={handleNextSport}
          className="text-[color:var(--color-text-muted)] shrink-0 hover:text-[color:var(--color-text-strong)] p-1 h-auto transition-transform active:scale-90"
        >
          <ChevronRight size={18} />
        </Button>
      </div>

      {/* Divider */}
      <div className="h-px w-full bg-[color:var(--color-border)]/60 my-0.5" />

      {/* Library items list — Exactly 3 items 1:1 screenshot */}
      <div className="flex flex-1 flex-col gap-2.5 max-h-[225px] overflow-y-auto pr-0.5 py-1">
        {(libraryItems ?? []).length === 0 ? (
          <div className="flex flex-1 items-center justify-center px-4 py-8 text-center text-xs text-[color:var(--color-text-muted)]">
            No hay sesiones en la biblioteca para este deporte.
          </div>
        ) : (
          (libraryItems ?? []).map((item) => (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              draggable={true}
              onDragStart={(e) => {
                e.dataTransfer.setData(
                  'application/json',
                  JSON.stringify({ type: 'library-item', item }),
                );
                e.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => onCreateSession?.(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onCreateSession?.(item);
                }
              }}
              className="group flex cursor-grab active:cursor-grabbing items-center gap-3 rounded-[18px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs hover:border-[color:var(--color-border-strong)] active:translate-y-0 active:scale-[0.98] shadow-2xs h-[66px] shrink-0"
            >
              {/* drag grip 6-dots */}
              <span className="shrink-0 text-[color:var(--color-text-faint)] opacity-40 group-hover:opacity-80 transition-opacity">
                <svg width="8" height="12" viewBox="0 0 8 12" fill="none">
                  <circle cx="2" cy="2" r="1" fill="currentColor" />
                  <circle cx="6" cy="2" r="1" fill="currentColor" />
                  <circle cx="2" cy="6" r="1" fill="currentColor" />
                  <circle cx="6" cy="6" r="1" fill="currentColor" />
                  <circle cx="2" cy="10" r="1" fill="currentColor" />
                  <circle cx="6" cy="10" r="1" fill="currentColor" />
                </svg>
              </span>

              {/* Light gray rounded square for sport icon */}
              <span className="flex size-[42px] shrink-0 items-center justify-center rounded-[14px] bg-[color:var(--color-surface-inset)] transition-transform group-hover:scale-105">
                <SportGlyph
                  name={getSportGlyph(item.sportId ?? 'swimming') as never}
                  size={22}
                  className="text-[color:var(--color-text-strong)]"
                />
              </span>

              {/* Title & Detail */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[color:var(--color-text-strong)] leading-tight">
                  {item.title}
                </p>
                <p className="truncate text-xs font-medium text-[color:var(--color-text-muted)] mt-0.5">
                  {item.detail}
                </p>
              </div>

              {/* Plus button inside light gray rounded square */}
              <Button
                variant="ghost"
                eventId="planning.session.create"
                onClick={(e) => {
                  e.stopPropagation();
                  onCreateSession?.(item);
                }}
                className="flex size-[36px] shrink-0 items-center justify-center rounded-[12px] bg-[color:var(--color-surface-inset)] border border-transparent p-0 hover:bg-[color:var(--color-border)] hover:scale-105 transition-all"
              >
                <Plus size={18} strokeWidth={2} className="text-[color:var(--color-text-strong)]" />
              </Button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

// ─── HERO BAR: days bars chart ────────────────────────────────────────────────
function DayBarsChart({
  weekDays,
  sessions,
  todayIndex,
}: {
  weekDays?: { dayNumber: number; tss?: number }[];
  sessions?: WeeklyPlannerViewProps['sessions'];
  todayIndex: number;
}) {
  return (
    <div className="flex flex-col items-center gap-1.5">
      {/* Bars */}
      <div className="flex items-end gap-2.5 h-[44px]">
        {WEEKDAY_SHORT.map((label, i) => {
          const daySessions = sessions?.filter((s) => s.dayIndex === i) ?? [];
          const sessionTss = daySessions.reduce((acc, curr) => acc + (curr.tss ?? 0), 0);
          const dayTss = weekDays?.[i]?.tss ?? sessionTss;
          const hasContent = dayTss > 0 || daySessions.length > 0;
          const h = hasContent ? Math.min(Math.max(Math.round((dayTss / 120) * 38), 10), 42) : 4;
          const isToday = i === todayIndex;

          return (
            <div
              key={label}
              title={`${label}: ${dayTss} TSS`}
              className={cn(
                'w-[22px] rounded-[3px] transition-all duration-300 hover:scale-y-110 origin-bottom',
                isToday
                  ? 'bg-[color:var(--color-primary)] ring-2 ring-[color:var(--color-primary)]/40 shadow-2xs'
                  : hasContent
                    ? 'bg-[color:var(--color-primary)]/85'
                    : 'bg-[color:var(--color-surface-inset)]',
              )}
              style={{
                height: `${h}px`,
              }}
            />
          );
        })}
      </div>
      {/* Labels */}
      <div className="flex gap-2.5">
        {WEEKDAY_SHORT.map((label, i) => (
          <span
            key={label}
            className={cn(
              'w-[22px] text-center text-xs font-black tracking-wider',
              i === todayIndex
                ? 'text-[color:var(--color-primary-dark)]'
                : 'text-[color:var(--color-text-strong)]',
            )}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}

// ─── Main View ─────────────────────────────────────────────────────────────────

export function WeeklyPlannerView({
  currentSeasonName,
  seasons,
  nextSession,
  load,
  sessions,
  todayIndex,
  selectedSessionId,
  onSelectSession,
  onCreateSession,
  onMoveSession,
  creating,
  weekDays,
  libraryItems,
  selectedLibrarySportId,
  onSelectLibrarySport,
  librarySportsList,
  onPrevPeriod,
  onNextPeriod,
}: WeeklyPlannerViewProps) {
  const dict = useDict(PLANNING_DICTIONARIES);
  const [plannerViewMode, setPlannerViewMode] = useState<'week' | 'month'>('week');
  const [libraryOpen, setLibraryOpen] = useState(true);

  const [smallModalOpen, setSmallModalOpen] = useState(false);
  const [smallModalDate, setSmallModalDate] = useState<string | undefined>();

  const handleCreateSessionFromView = useCallback(
    (
      item?: WeeklyPlannerViewProps['libraryItems'] extends (infer U)[] ? U : never,
      dayIndex?: number,
    ) => {
      if (!item && dayIndex !== undefined) {
        // Formatear la fecha del día elegido para el modal pequeño
        const d = new Date();
        const mondayOffset = (d.getDay() + 6) % 7;
        const targetDate = new Date(d.setDate(d.getDate() - mondayOffset + dayIndex));
        const iso = `${targetDate.getFullYear()}-${String(targetDate.getMonth() + 1).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;
        setSmallModalDate(iso);
        setSmallModalOpen(true);
      } else {
        onCreateSession?.(item, dayIndex);
      }
    },
    [onCreateSession],
  );

  return (
    <div className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6">
      {/* ══════════════════════════════════════════════════════════════════
          HEADER — Figma SVG2 (Idéntica posición en Programación, Semana y Mes)
      ═══════════════════════════════════════════════════════════════════ */}
      <header className="relative flex flex-wrap items-center justify-between gap-4 py-2">
        {/* Left */}
        <div className="flex items-center gap-4 w-full md:w-auto">
          <h1 className="text-xl font-extrabold text-[color:var(--color-text-strong)] tracking-tight">
            {plannerViewMode === 'month' ? 'Planificador mensual' : 'Planificador semanal'}
          </h1>
        </div>

        {/* Center: SeasonSelector + View mode tabs (Semana | Mes) perfectamente centrados */}
        <div className="flex w-full justify-center md:absolute md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-auto z-10">
          <div className="flex items-center gap-2">
            <SeasonSelector
              currentSeasonName={currentSeasonName ?? 'TRIATLON 2026'}
              seasons={seasons}
            />

            <div
              className="inline-flex items-center gap-1 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-2xs"
              role="tablist"
              aria-label="Vista del calendario"
            >
              <Button
                type="button"
                variant="ghost"
                eventId="planning.calendar.change_tab"
                onClick={() => setPlannerViewMode('week')}
                role="tab"
                aria-selected={plannerViewMode === 'week'}
                className={cn(
                  'relative inline-flex items-center justify-center whitespace-nowrap font-[family-name:var(--font-body)] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] h-8 gap-1.5 rounded-md text-xs font-semibold py-1.5 px-3 transition-colors border select-none',
                  plannerViewMode === 'week'
                    ? 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]'
                    : 'border-transparent text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]/50 bg-transparent',
                )}
              >
                <Columns3 size={14} strokeWidth={1.75} className="shrink-0" />
                Semana
              </Button>

              <Button
                type="button"
                variant="ghost"
                eventId="planning.calendar.change_tab"
                onClick={() => setPlannerViewMode('month')}
                role="tab"
                aria-selected={plannerViewMode === 'month'}
                className={cn(
                  'relative inline-flex items-center justify-center whitespace-nowrap font-[family-name:var(--font-body)] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] h-8 gap-1.5 rounded-md text-xs font-semibold py-1.5 px-3 transition-colors border select-none',
                  plannerViewMode === 'month'
                    ? 'border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]'
                    : 'border-transparent text-[color:var(--color-text-faint)] hover:text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]/50 bg-transparent',
                )}
              >
                <CalendarCheck size={14} strokeWidth={1.75} className="shrink-0" />
                Mes
              </Button>
            </div>
          </div>
        </div>

        {/* Right: Nueva sesión */}
        <div className="flex items-center gap-3 w-full justify-center md:w-auto md:justify-end">
          <Button
            variant="primary"
            eventId="planning.session.create"
            onClick={() => onCreateSession?.()}
            disabled={!onCreateSession || creating}
            className="flex h-[36px] items-center justify-center gap-1.5 rounded-[8px] bg-[color:var(--color-primary)] px-4 text-[color:var(--color-on-primary)] transition-all hover:opacity-90 active:scale-95 disabled:opacity-50 shadow-xs"
          >
            <Plus size={15} strokeWidth={2} className="text-[color:var(--color-on-primary)]" />
            <span className="text-xs font-bold">{creating ? 'Creando…' : 'Nueva sesión'}</span>
          </Button>
        </div>
      </header>

      {/* ══════════════════════════════════════════════════════════════════
          HERO BAR (84px) — Figma SVG1 (Fondo Blanco 1:1 Screenshot)
      ═══════════════════════════════════════════════════════════════════ */}
      <div className="flex h-[76px] shrink-0 items-center justify-between px-4 bg-[color:var(--color-surface)] p-2">
        {/* LEFT: Next session */}
        <div className="flex shrink-0 items-center gap-3">
          <Bell
            size={18}
            strokeWidth={1.5}
            className="shrink-0 text-[color:var(--color-text-strong)] animate-pulse"
          />
          <div className="flex flex-col">
            <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
              {nextSession?.title ?? 'Natación'}
            </span>
            <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              PRÓXIMA SESIÓN
            </span>
            <span className="text-2xs text-[color:var(--color-text-muted)]">
              {nextSession?.meta ?? 'mañana · 07:00 · 45 min'}
            </span>
          </div>
        </div>

        {/* CENTER: 7-day bars chart con navegación circular de semanas */}
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="ghost"
            eventId="planning.calendar.prev_week"
            onClick={onPrevPeriod}
            className="flex size-7 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] transition-all shadow-2xs p-0 cursor-pointer active:scale-95 shrink-0"
            title="Semana anterior"
          >
            <ChevronLeft size={15} strokeWidth={2} />
          </Button>

          <DayBarsChart weekDays={weekDays} sessions={sessions} todayIndex={todayIndex} />

          <Button
            variant="ghost"
            eventId="planning.calendar.next_week"
            onClick={onNextPeriod}
            className="flex size-7 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] transition-all shadow-2xs p-0 cursor-pointer active:scale-95 shrink-0"
            title="Semana siguiente"
          >
            <ChevronRight size={15} strokeWidth={2} />
          </Button>
        </div>

        {/* RIGHT: Stats */}
        <div className="flex shrink-0 items-center gap-6">
          {/* Completadas */}
          <div className="flex items-center gap-2.5">
            <Clock
              size={18}
              strokeWidth={1.5}
              className="shrink-0 text-[color:var(--color-text-strong)]"
            />
            <div className="flex flex-col">
              <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
                {load?.done ?? '12h 32m 15s'}
              </span>
              <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                COMPLETADAS
              </span>
              <span className="text-2xs text-[color:var(--color-text-muted)]">
                {load?.completedCount ?? '12'} / {load?.totalCount ?? '14'} planificadas
              </span>
            </div>
          </div>

          {/* Divider */}
          <div className="h-10 w-px bg-[color:var(--color-border)]" />

          {/* Carga semanal / TSS */}
          <div className="flex items-center gap-2.5">
            <Zap
              size={18}
              strokeWidth={1.5}
              className="shrink-0 text-[color:var(--color-text-strong)]"
            />
            <div className="flex flex-col">
              <span className="text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
                {load?.hint ?? '420 Uds'}
              </span>
              <span className="text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                CARGA SEMANAL
              </span>
              <span className="text-2xs text-[color:var(--color-text-muted)]">
                {load?.hintSubLabel ?? 'zona óptima'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* ── PHASE BAR ──────────────────────────────────────────────── */}
      <div className="flex shrink-0 items-center gap-3 px-2">
        {/* Phase dots */}
        <div className="flex shrink-0 items-center gap-1">
          <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-primary)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-primary)]" />
          <span className="relative h-2.5 w-2.5">
            <span className="absolute inset-0 rounded-full bg-[color:var(--color-primary)]/75 animate-ping" />
            <span className="relative block h-2.5 w-2.5 rounded-full bg-[color:var(--color-text-muted)]" />
          </span>
          <span className="h-2.5 w-2.5 rounded-full bg-[color:var(--color-border)]" />
        </div>
        <span className="shrink-0 text-2xs font-bold uppercase tracking-wider text-[color:var(--color-text-faint)]">
          FASE DE CARGA · SEMANA 3 DE 4
        </span>
        <div className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[color:var(--color-surface-inset)]">
          <div
            className="absolute inset-y-0 left-0 rounded-full bg-[color:var(--color-primary)] transition-all duration-500 ease-out"
            style={{ width: `${load?.percent ?? 93}%` }}
          />
        </div>
        <span className="shrink-0 text-2xs font-semibold text-[color:var(--color-text-strong)]">
          420 / 450 Uds
        </span>
        <span className="shrink-0 text-2xs font-medium text-[color:var(--color-text-muted)]">
          al ritmo actual lo cierras el sábado
        </span>
      </div>

      {/* ── GRID (WEEKLY / MONTHLY) + LIBRARY ───────────────────────── */}
      <div className="flex min-h-0 flex-1 gap-3 overflow-hidden">
        {plannerViewMode !== 'month' ? (
          /* 7-day grid */
          <div className="flex min-w-0 flex-1 gap-2 overflow-hidden">
            {WEEKDAY_LABELS.map((dayLabel, i) => {
              const dayData = weekDays?.[i];
              const daySessions = sessions.filter((s) => s.dayIndex === i);
              return (
                <DayColumn
                  key={dayLabel}
                  dayLabel={dayLabel}
                  dayNumber={dayData?.dayNumber}
                  dayIndex={i}
                  isToday={i === todayIndex}
                  tss={dayData?.tss}
                  sessions={daySessions}
                  selectedSessionId={selectedSessionId}
                  onSelectSession={onSelectSession}
                  onCreateSession={handleCreateSessionFromView}
                  onMoveSession={onMoveSession}
                />
              );
            })}
          </div>
        ) : (
          /* Full Month Grid (35 cells) */
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            <MonthPlannerGrid
              sessions={sessions}
              todayIndex={todayIndex}
              onSelectSession={onSelectSession}
              onCreateSession={handleCreateSessionFromView}
              onMoveSession={onMoveSession}
            />
          </div>
        )}

        {/* Library sidebar */}
        {libraryOpen ? (
          <LibraryPanel
            libraryItems={libraryItems ?? []}
            selectedSportId={selectedLibrarySportId ?? ''}
            onSelectSport={onSelectLibrarySport ?? (() => {})}
            sportsList={librarySportsList ?? []}
            onClose={() => setLibraryOpen(false)}
            onCreateSession={onCreateSession}
          />
        ) : (
          <Button
            variant="ghost"
            eventId="planning.session.create"
            onClick={() => setLibraryOpen(true)}
            title="Abrir Biblioteca de Sesiones"
            className="group flex min-h-0 flex-1 self-stretch w-[48px] shrink-0 flex-col items-center justify-between py-6 rounded-[20px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-surface-inset)]/50 transition-all duration-300 cursor-pointer shadow-2xs hover:shadow-xs active:scale-95"
          >
            <Layers
              size={20}
              className="text-[color:var(--color-text-strong)] group-hover:scale-110 transition-transform"
            />
            <span className="[writing-mode:vertical-lr] rotate-180 text-2xs font-extrabold tracking-widest text-[color:var(--color-text-muted)] group-hover:text-[color:var(--color-text-strong)] transition-colors">
              BIBLIOTECA
            </span>
            <ChevronLeft
              size={18}
              className="text-[color:var(--color-text-faint)] group-hover:text-[color:var(--color-text-strong)] transition-transform group-hover:-translate-x-0.5"
            />
          </Button>
        )}
      </div>

      {smallModalOpen && (
        <NewSessionModal
          open={smallModalOpen}
          initialDate={smallModalDate}
          onClose={() => setSmallModalOpen(false)}
        />
      )}
    </div>
  );
}
