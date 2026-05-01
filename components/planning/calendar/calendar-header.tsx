'use client';

// R011 Calendar — header compacto.
// Patrón: ContextBar (atleta · temporada · semanas, en un solo trigger expandible) + acciones
// rápidas + CTA "Nueva sesión". Replica estética Figma pero condensado a 1 fila.

import { Button } from '@/components/ui/button';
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
  Plus,
  RotateCw,
  Settings2,
  Share2,
  Sparkles,
  ZoomIn,
} from 'lucide-react';

interface CalendarHeaderProps {
  onNewSession: () => void;
  onSikuGenerate?: () => void;
}

export function CalendarHeader({ onNewSession, onSikuGenerate }: CalendarHeaderProps) {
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
    <header
      className="mb-5 flex flex-wrap items-center gap-2"
      data-component-id="CMP-R011.C001-CAL-Header"
    >
      <Popover>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="group flex h-10 items-center gap-2.5 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-2.5 transition outline-none hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
            aria-label="Cambiar atleta, temporada o nº semanas"
          >
            <span
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold text-white"
              style={{ background: athlete.avatarColor }}
            >
              {initials}
            </span>
            <div className="flex items-center gap-1.5 text-[12.5px]">
              <span className="font-medium text-[color:var(--color-text-strong)]">
                {athlete.name.split(' ')[0]} {athlete.name.split(' ')[1]?.[0]}.
              </span>
              <span className="text-[color:var(--color-text-faint)]">·</span>
              <span className="text-[color:var(--color-text-muted)]">{seasonShort}</span>
              <span className="text-[color:var(--color-text-faint)]">·</span>
              <span className="font-mono text-[color:var(--color-text-muted)]">
                {weeksVisible} sem
              </span>
            </div>
            <ChevronDown
              size={14}
              strokeWidth={1.75}
              className="text-[color:var(--color-text-muted)] transition group-data-[state=open]:rotate-180"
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

      <div className="ml-auto flex items-center gap-1.5">
        <IconButton label="Compartir">
          <Share2 size={14} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Refrescar">
          <RotateCw size={14} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Acercar">
          <ZoomIn size={14} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Exportar">
          <Download size={14} strokeWidth={1.75} />
        </IconButton>
        <IconButton label="Ajustes calendario">
          <Settings2 size={14} strokeWidth={1.75} />
        </IconButton>

        <span className="mx-1 h-5 w-px bg-[color:var(--color-border)]" aria-hidden />

        {onSikuGenerate && (
          <button
            type="button"
            onClick={onSikuGenerate}
            className="flex h-9 items-center gap-1.5 rounded-lg border border-[color:var(--color-accent-soft)] bg-[color:var(--color-accent-soft)] px-3 text-[12.5px] font-medium text-[color:var(--color-accent)] transition outline-none hover:brightness-95 focus-visible:ring-2 focus-visible:ring-[color:var(--color-accent)]"
          >
            <Sparkles size={13} strokeWidth={2} />
            Generar con SIKU
          </button>
        )}

        <Button size="sm" onClick={onNewSession} className="h-9 gap-1.5 px-3.5">
          <Plus size={14} strokeWidth={2.25} />
          Nueva sesión
        </Button>
      </div>
    </header>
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

function IconButton({
  children,
  label,
  active,
  onClick,
}: {
  children: React.ReactNode;
  label: string;
  active?: boolean;
  onClick?: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        'flex h-9 w-9 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition outline-none',
        'hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]',
        'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
        active && 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]',
      )}
    >
      {children}
    </button>
  );
}
