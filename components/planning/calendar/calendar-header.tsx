'use client';

// R011 Calendar — header compacto unificado (contexto + acciones + toolbar).
// Patrón: ContextBar (atleta · temporada · semanas) + acciones rápidas + toolbar embebida.

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { getAthletes, getSeasons } from '@/lib/data/calendar-mocks';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { WeeksVisible } from '@/lib/data/calendar-types';
import { cn } from '@/lib/utils/cn';
import {
  ChevronDown,
  Download,
  MoreHorizontal,
  RotateCw,
  Settings2,
  Share2,
  Sparkles,
  ZoomIn,
} from 'lucide-react';
import { CalendarFiltersBar, CalendarToolbarRow } from './calendar-toolbar';

interface CalendarHeaderProps {
  onSikuGenerate?: () => void;
}

export function CalendarHeader({ onSikuGenerate }: CalendarHeaderProps) {
  const athleteId = useCalendarStore((s) => s.athleteId);
  const seasonId = useCalendarStore((s) => s.seasonId);
  const weeksVisible = useCalendarStore((s) => s.weeksVisible);
  const setAthlete = useCalendarStore((s) => s.setAthlete);
  const setSeason = useCalendarStore((s) => s.setSeason);
  const setWeeksVisible = useCalendarStore((s) => s.setWeeksVisible);

  const athletes = getAthletes();
  const seasons = getSeasons();
  if (athletes.length === 0 || seasons.length === 0) return null;
  const athlete = athletes.find((a) => a.id === athleteId) ?? athletes[0];
  const season = seasons.find((s) => s.id === seasonId) ?? seasons[0];
  const initials = athlete.name
    .split(' ')
    .slice(0, 2)
    .map((p) => p[0])
    .join('');
  const seasonShort = season.name.replace(/^Temporada\s+/i, 'T.');

  return (
    <div
      className="sticky top-0 z-20 -mx-12 flex flex-col gap-1.5 px-12"
      data-component-id="CMP-R011.C001-CAL-HeaderSticky"
    >
    <header
      className="overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)]/95 shadow-[var(--shadow-sm)] backdrop-blur-md"
      data-component-id="CMP-R011.C001-CAL-Header"
    >
      <div className="flex h-10 items-center gap-1.5 px-1.5">
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="group flex h-8 min-w-0 items-center gap-2 rounded-md px-1.5 transition outline-none hover:bg-[color:var(--color-surface-muted)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            aria-label="Cambiar atleta, temporada o nº semanas"
          >
            <span
              className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-semibold text-white"
              style={{ background: athlete.avatarColor }}
            >
              {initials}
            </span>
            <span className="hidden items-center gap-1.5 text-[12px] sm:flex">
              <span className="font-medium text-[color:var(--color-text-strong)]">
                {athlete.name.split(' ')[0]} {athlete.name.split(' ')[1]?.[0]}.
              </span>
              <span className="text-[color:var(--color-text-faint)]">·</span>
              <span className="text-[color:var(--color-text-muted)]">{seasonShort}</span>
              <span className="text-[color:var(--color-text-faint)]">·</span>
              <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                {weeksVisible}w
              </span>
            </span>
            <ChevronDown
              size={12}
              strokeWidth={2}
              className="text-[color:var(--color-text-faint)] transition group-data-[state=open]:rotate-180"
            />
          </button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-[340px]">
          <div className="flex flex-col gap-3">
            <ContextField label="Atleta">
              <Select value={athleteId} onValueChange={setAthlete}>
                <SelectTrigger className="h-9 px-3 text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {athletes.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </ContextField>
            <ContextField label="Temporada">
              <Select value={seasonId} onValueChange={setSeason}>
                <SelectTrigger className="h-9 px-3 text-[13px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {seasons.map((s) => (
                    <SelectItem key={s.id} value={s.id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </ContextField>
            <ContextField label="Nº semanas visibles">
              <div className="flex items-center gap-1 rounded-md bg-[color:var(--color-surface-muted)] p-0.5">
                {([1, 2, 3, 4, 6] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setWeeksVisible(n as WeeksVisible)}
                    className={cn(
                      'flex-1 rounded-[5px] py-1 font-mono text-[11px] font-semibold transition outline-none',
                      weeksVisible === n
                        ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-[var(--shadow-sm)]'
                        : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                      'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </ContextField>
          </div>
        </PopoverContent>
      </Popover>

      <div className="ml-auto flex items-center gap-1">
        {onSikuGenerate && (
          <button
            type="button"
            onClick={onSikuGenerate}
            className="flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-accent)]/40 bg-[color:var(--color-accent-soft)] px-2.5 text-[12px] font-medium text-[color:var(--color-accent)] transition outline-none hover:bg-[color:var(--color-accent-soft)]/70 hover:border-[color:var(--color-accent)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent)]"
          >
            <Sparkles size={12} strokeWidth={2} />
            <span>Generar con SIKU</span>
          </button>
        )}

        <span className="mx-0.5 h-5 w-px bg-[color:var(--color-border)]" aria-hidden />

        <ActionsMenu />
      </div>
      </div>

      <div className="border-t border-[color:var(--color-border-soft)] px-2.5 py-1.5">
        <CalendarToolbarRow />
      </div>
    </header>
    <CalendarFiltersBar />
    </div>
  );
}

function ActionsMenu() {
  const items: Array<{ label: string; icon: typeof Share2 }> = [
    { label: 'Compartir', icon: Share2 },
    { label: 'Refrescar', icon: RotateCw },
    { label: 'Acercar', icon: ZoomIn },
    { label: 'Exportar', icon: Download },
    { label: 'Ajustes calendario', icon: Settings2 },
  ];
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Más acciones"
          title="Más acciones"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition outline-none hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] data-[state=open]:bg-[color:var(--color-surface-muted)] data-[state=open]:text-[color:var(--color-text)]"
        >
          <MoreHorizontal size={14} strokeWidth={1.75} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[200px] p-1">
        <ul role="menu" className="flex flex-col">
          {items.map(({ label, icon: Icon }) => (
            <li key={label} role="none">
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[12.5px] text-[color:var(--color-text)] transition outline-none hover:bg-[color:var(--color-surface-muted)] focus-visible:bg-[color:var(--color-surface-muted)]"
              >
                <Icon
                  size={14}
                  strokeWidth={1.75}
                  className="text-[color:var(--color-text-muted)]"
                />
                <span>{label}</span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function ContextField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      {children}
    </div>
  );
}

