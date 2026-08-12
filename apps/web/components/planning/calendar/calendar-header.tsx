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
  const firstAthlete = athletes[0];
  const firstSeason = seasons[0];
  if (!firstAthlete || !firstSeason) return null;
  const athlete = athletes.find((a) => a.id === athleteId) ?? firstAthlete;
  const season = seasons.find((s) => s.id === seasonId) ?? firstSeason;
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
        className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)]/92 shadow-[0_1px_2px_-1px_rgb(0_0_0/0.08),0_4px_12px_-6px_rgb(0_0_0/0.06)] backdrop-blur-md"
        data-component-id="CMP-R011.C001-CAL-Header"
      >
        <div className="flex h-11 items-center gap-2 px-2">
          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                className="group flex h-8 min-w-0 items-center gap-2.5 rounded-lg px-1.5 pr-2 transition-colors duration-150 ease-out outline-none hover:bg-[color:var(--color-surface-muted)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] data-[state=open]:bg-[color:var(--color-surface-muted)]"
                aria-label="Cambiar atleta o temporada"
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-2xs font-semibold tracking-wide text-white shadow-[inset_0_-1px_0_rgb(0_0_0/0.12)]"
                  style={{ background: athlete.avatarColor }}
                >
                  {initials}
                </span>
                <span className="hidden items-baseline gap-1.5 sm:flex">
                  <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">
                    {athlete.name.split(' ')[0]} {athlete.name.split(' ')[1]?.[0]}.
                  </span>
                  <span className="font-mono text-2xs font-medium uppercase tracking-wider text-[color:var(--color-text-muted)]">
                    {seasonShort}
                  </span>
                </span>
                <ChevronDown
                  size={12}
                  strokeWidth={2}
                  className="text-[color:var(--color-text-faint)] transition-transform duration-200 ease-out group-data-[state=open]:rotate-180"
                />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[300px]">
              <div className="flex flex-col gap-3">
                <ContextField label="Atleta">
                  <Select value={athleteId} onValueChange={setAthlete}>
                    <SelectTrigger className="h-9 px-3 text-sm">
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
                    <SelectTrigger className="h-9 px-3 text-sm">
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
              </div>
            </PopoverContent>
          </Popover>

          <Popover>
            <PopoverTrigger asChild>
              <button
                type="button"
                aria-label={`Cambiar nº de semanas visibles · actualmente ${weeksVisible}`}
                title="Nº de semanas visibles"
                className="group flex h-7 items-center gap-1 rounded-md bg-[color:var(--color-surface-muted)]/60 px-1.5 transition-colors duration-150 ease-out outline-none hover:bg-[color:var(--color-surface-muted)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] data-[state=open]:bg-[color:var(--color-surface-muted)]"
              >
                <span className="font-mono text-2xs font-semibold tabular-nums text-[color:var(--color-text-muted)] group-hover:text-[color:var(--color-text-strong)] group-data-[state=open]:text-[color:var(--color-text-strong)]">
                  {weeksVisible}w
                </span>
                <ChevronDown
                  size={11}
                  strokeWidth={2}
                  className="text-[color:var(--color-text-faint)] transition-transform duration-200 ease-out group-data-[state=open]:rotate-180"
                />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-[220px]">
              <ContextField label="Nº semanas visibles">
                <div className="flex items-center gap-1 rounded-md bg-[color:var(--color-surface-muted)] p-0.5">
                  {([1, 2, 3, 4, 6] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setWeeksVisible(n as WeeksVisible)}
                      className={cn(
                        'flex-1 rounded-sm py-1 font-mono text-2xs font-semibold transition outline-none',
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
            </PopoverContent>
          </Popover>

          <div className="ml-auto flex items-center gap-1.5">
            {onSikuGenerate && (
              <button
                type="button"
                onClick={onSikuGenerate}
                className="group flex h-7 items-center gap-1.5 rounded-md bg-[color:var(--color-accent-soft)] px-2.5 text-xs font-semibold text-[color:var(--color-accent)] transition-colors duration-150 ease-out outline-none hover:bg-[color:var(--color-accent)] hover:text-[color:var(--color-on-primary)] hover:text-[var(--color-on-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent)]"
              >
                <Sparkles
                  size={12}
                  strokeWidth={2.25}
                  className="transition-transform duration-300 ease-out group-hover:rotate-12"
                />
                <span>SIKU</span>
              </button>
            )}

            <span className="mx-1 h-6 w-px bg-[color:var(--color-border-soft)]" aria-hidden />

            <ActionsMenu />
          </div>
        </div>

        <div className="px-2 pb-2 pt-1">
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
          className="flex h-7 w-7 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors duration-150 ease-out outline-none hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] data-[state=open]:bg-[color:var(--color-surface-muted)] data-[state=open]:text-[color:var(--color-text-strong)]"
        >
          <MoreHorizontal size={15} strokeWidth={2} />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[200px] p-1">
        <ul role="menu" className="flex flex-col">
          {items.map(({ label, icon: Icon }) => (
            <li key={label} role="none">
              <button
                type="button"
                role="menuitem"
                className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] transition outline-none hover:bg-[color:var(--color-surface-muted)] focus-visible:bg-[color:var(--color-surface-muted)]"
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
      <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
        {label}
      </span>
      {children}
    </div>
  );
}
