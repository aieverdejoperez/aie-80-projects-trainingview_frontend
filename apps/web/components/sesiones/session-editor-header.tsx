'use client';

// CMP-R012.C001-EDITOR-Header — top bar del editor SIKU.
// Fila 1: Atleta · Temporada · Fecha · Hora + acciones (cloud sync · refresh · download · share · settings).
// Fila 2: SportProfileBar embebido (sport · specific · intensity · material) — un solo card.
// Tokens-only (no hex literales). A11y: cada selector con aria-label, acciones con title + sr-only.

import { useUpdateSessionMutation } from '@/features/planning/sessions/api/queries';
import { toUpdateSessionRequest } from '@/lib/data/session-editor-mappers';
import { MOCK_ATHLETES, MOCK_SEASONS } from '@/lib/data/session-editor-mocks';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { cn } from '@/lib/utils/cn';
import * as Popover from '@radix-ui/react-popover';
import {
  CalendarDays,
  Check,
  ChevronDown,
  Clock as ClockIcon,
  Cloud,
  CloudOff,
  Download,
  Loader2,
  RefreshCw,
  Settings as SettingsIcon,
  Share2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { SportProfileBar } from './sport-profile-bar';

// Formatea ISO YYYY-MM-DD → "02 May 2026"
function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const months = [
    'Ene',
    'Feb',
    'Mar',
    'Abr',
    'May',
    'Jun',
    'Jul',
    'Ago',
    'Sep',
    'Oct',
    'Nov',
    'Dic',
  ];
  return `${String(d).padStart(2, '0')} ${months[m - 1]} ${y}`;
}

interface PillSelectProps {
  label: string;
  value: string;
  ariaLabel: string;
  iconLeft?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

function PillSelect({ label, value, ariaLabel, iconLeft, className, children }: PillSelectProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={ariaLabel}
        className={cn(
          'group flex h-8 min-w-0 items-center gap-2 rounded-full border border-[color:var(--color-border)]',
          'bg-[color:var(--color-surface)] px-2.5 text-xs font-medium text-[color:var(--color-text)]',
          'transition-[border-color,background-color,box-shadow] duration-150 outline-none',
          'hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)]',
          'data-[state=open]:border-[color:var(--color-primary)] data-[state=open]:ring-2 data-[state=open]:ring-[color:var(--color-primary-soft)]',
          className,
        )}
      >
        {iconLeft && <span className="text-[color:var(--color-text-muted)]">{iconLeft}</span>}
        <span className="truncate">{value || label}</span>
        <ChevronDown
          className="ml-1 h-3.5 w-3.5 shrink-0 text-[color:var(--color-text-muted)] transition-transform group-data-[state=open]:rotate-180"
          aria-hidden
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 min-w-[220px] overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface PillItemProps {
  selected: boolean;
  onSelect: () => void;
  primary: string;
  secondary?: string;
  badge?: string;
}

function PillItem({ selected, onSelect, primary, secondary, badge }: PillItemProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-sm outline-none',
        'transition-colors',
        selected
          ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
          : 'text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]',
        'focus-visible:bg-[color:var(--color-primary-soft)] focus-visible:text-[color:var(--color-text-strong)]',
      )}
    >
      <span className="flex h-4 w-4 items-center justify-center text-[color:var(--color-text-strong)]">
        {selected && <Check className="h-3.5 w-3.5" />}
      </span>
      <span className="flex flex-1 flex-col">
        <span className="font-medium leading-tight">{primary}</span>
        {secondary && (
          <span className="text-2xs text-[color:var(--color-text-muted)]">{secondary}</span>
        )}
      </span>
      {badge && (
        <span className="rounded-full bg-[color:var(--color-primary-soft)] px-2 py-0.5 text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-text-strong)]">
          {badge}
        </span>
      )}
    </button>
  );
}

interface ActionIconProps {
  label: string;
  onClick?: () => void;
  highlight?: boolean;
  spinning?: boolean;
  children: React.ReactNode;
}

function ActionIcon({ label, onClick, highlight, spinning, children }: ActionIconProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        'group/act relative flex h-7 w-7 items-center justify-center rounded-full outline-none',
        'text-[color:var(--color-text-muted)] transition-[transform,background-color,color,box-shadow] duration-150',
        'hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)]',
        'focus-visible:bg-[color:var(--color-primary-soft)] focus-visible:text-[color:var(--color-text-strong)]',
        'active:scale-[0.94]',
        highlight &&
          'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)] shadow-[inset_0_0_0_1px_color-mix(in_oklch,var(--color-primary)_30%,transparent)] hover:bg-[color:var(--color-primary-soft)]',
      )}
    >
      <span className={cn('inline-flex', spinning && 'animate-spin')}>{children}</span>
    </button>
  );
}

export function SessionEditorHeader() {
  const draft = useSessionEditorStore((s) => s.draft);
  const setAthlete = useSessionEditorStore((s) => s.setAthlete);
  const setSeason = useSessionEditorStore((s) => s.setSeason);
  const setDate = useSessionEditorStore((s) => s.setDate);
  const setTime = useSessionEditorStore((s) => s.setTime);
  const save = useSessionEditorStore((s) => s.save);
  const reset = useSessionEditorStore((s) => s.reset);
  const [syncError, setSyncError] = useState<string | null>(null);

  // PATCH training-sessions/{id} vía el contrato real (features/planning/sessions/api/
  // contracts/sessions.contract.ts). El backend aún no expone el endpoint (TV-699,
  // Descartada) — hoy resuelve contra el mock MSW, igual que el resto de la app
  // mock-first; cuando Pedro lo implemente, esto empieza a persistir de verdad sin
  // tocar este componente.
  const updateSession = useUpdateSessionMutation({
    onSuccess: () => {
      setSyncError(null);
      save();
    },
    onError: () => {
      setSyncError('No se pudo guardar la sesión. Reintenta.');
    },
  });
  const syncing = updateSession.isPending;

  const athlete = useMemo(
    () => MOCK_ATHLETES.find((a) => a.id === draft.athleteId) ?? MOCK_ATHLETES[0]!,
    [draft.athleteId],
  );
  const season = useMemo(
    () => MOCK_SEASONS.find((s) => s.id === draft.seasonId) ?? MOCK_SEASONS[0]!,
    [draft.seasonId],
  );

  function onSync() {
    setSyncError(null);
    updateSession.mutate({ id: draft.id, body: toUpdateSessionRequest(draft) });
  }

  return (
    <header
      data-component-id="CMP-R012.C001-EDITOR-Header"
      className="relative flex flex-col gap-1.5 rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 shadow-[var(--shadow-sm)]"
    >
      <div className="flex items-center gap-2">
        {/* Avatar atleta · degradado coherente con calendar-store */}
        <div
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-2xs font-semibold text-white shadow-[var(--shadow-sm)]"
          style={{
            background: `linear-gradient(135deg, ${athlete.avatarColor}, color-mix(in oklch, ${athlete.avatarColor} 70%, var(--color-primary)))`,
          }}
          aria-hidden
        >
          {athlete.name
            .split(' ')
            .slice(0, 2)
            .map((p) => p[0])
            .join('')
            .toUpperCase()}
        </div>

        {/* Atleta */}
        <PillSelect
          label="Atleta"
          ariaLabel="Seleccionar atleta"
          value={athlete.name}
          className="max-w-[220px]"
        >
          {MOCK_ATHLETES.map((a) => (
            <PillItem
              key={a.id}
              selected={a.id === draft.athleteId}
              onSelect={() => setAthlete(a.id)}
              primary={a.name}
              secondary={a.role}
            />
          ))}
        </PillSelect>

        {/* Temporada */}
        <PillSelect
          label="Temporada"
          ariaLabel="Seleccionar temporada"
          value={season.name}
          className="max-w-[200px]"
        >
          {MOCK_SEASONS.map((s) => (
            <PillItem
              key={s.id}
              selected={s.id === draft.seasonId}
              onSelect={() => setSeason(s.id)}
              primary={s.name}
              secondary={s.goal?.name}
              badge={s.sport.toUpperCase().slice(0, 3)}
            />
          ))}
        </PillSelect>

        {/* Fecha */}
        <PillSelect
          label="Fecha de la actividad"
          ariaLabel="Seleccionar fecha"
          value={formatDate(draft.date)}
          iconLeft={<CalendarDays className="h-3.5 w-3.5" aria-hidden />}
          className="max-w-[180px]"
        >
          <div className="flex flex-col gap-2 p-2">
            <label className="flex flex-col gap-1 text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]">
              Fecha
              <input
                type="date"
                value={draft.date}
                onChange={(e) => setDate(e.target.value)}
                className="rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-sm text-[color:var(--color-text)] outline-none focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]"
              />
            </label>
          </div>
        </PillSelect>

        {/* Hora */}
        <PillSelect
          label="Hora de la actividad"
          ariaLabel="Seleccionar hora"
          value={draft.time}
          iconLeft={<ClockIcon className="h-3.5 w-3.5" aria-hidden />}
          className="max-w-[140px]"
        >
          <div className="flex flex-col gap-2 p-2">
            <label className="flex flex-col gap-1 text-2xs font-semibold uppercase tracking-wide text-[color:var(--color-text-muted)]">
              Hora inicio
              <input
                type="time"
                value={draft.time}
                onChange={(e) => setTime(e.target.value)}
                className="rounded-[var(--radius-sm)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-sm text-[color:var(--color-text)] outline-none focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]"
              />
            </label>
          </div>
        </PillSelect>

        <div className="ml-auto flex items-center gap-1.5">
          {syncError && (
            <span role="alert" className="text-2xs font-medium text-[color:var(--color-danger)]">
              {syncError}
            </span>
          )}
          <div className="flex items-center gap-0.5 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/60 p-0.5">
            <ActionIcon
              label={syncError ?? (draft.dirty ? 'Guardar cambios' : 'Sincronizado')}
              onClick={onSync}
              highlight={draft.dirty || Boolean(syncError)}
              spinning={syncing}
            >
              {syncing ? (
                <Loader2 className="h-4 w-4" aria-hidden />
              ) : syncError || draft.dirty ? (
                <CloudOff className="h-4 w-4" aria-hidden />
              ) : (
                <Cloud className="h-4 w-4" aria-hidden />
              )}
            </ActionIcon>
            <ActionIcon label="Restablecer sesión" onClick={reset}>
              <RefreshCw className="h-4 w-4" aria-hidden />
            </ActionIcon>
            <span className="mx-0.5 h-4 w-px bg-[color:var(--color-border)]" aria-hidden />
            <ActionIcon label="Exportar sesión">
              <Download className="h-4 w-4" aria-hidden />
            </ActionIcon>
            <ActionIcon label="Compartir con coach">
              <Share2 className="h-4 w-4" aria-hidden />
            </ActionIcon>
            <ActionIcon label="Configuración avanzada">
              <SettingsIcon className="h-4 w-4" aria-hidden />
            </ActionIcon>
          </div>
        </div>
      </div>

      {/* Fila 2 · Sport profile (sport · specific · intensity · material) */}
      <div className="border-t border-[color:var(--color-border-soft)] pt-1.5">
        <SportProfileBar variant="embedded" />
      </div>
    </header>
  );
}
