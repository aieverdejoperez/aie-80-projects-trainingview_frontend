'use client';

// R011 Calendar — drawer modal con detalle de sesión seleccionada.
// Usa Radix Dialog Primitive (focus-trap, Escape, restore focus, aria-modal automático).

import { Button } from '@/components/ui/button';
import { ActivityIcon } from '@/components/ui/sport-icon';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { CalendarSession, IntensityZone } from '@/lib/data/calendar-types';
import {
  formatDistance,
  formatDuration,
  getActivityMeta,
  longWeekday,
  monthName,
  parseISODate,
  statusLabel,
  zoneColor,
} from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { Trash2, X } from 'lucide-react';

// TODO(R12/TV-863) cablear el selector de estado al resultado real
// (features/planning/activities): elegir 'finished' → useRecordActivityResultMutation
// y volver a 'planned' → useRemoveActivityResultMutation (retirar el resultado).
// Bloqueado por el mismo motivo que session-quick-actions.tsx: el panel opera sobre
// useCalendarStore con ids de fixture que no son activityId (uuid) del backend; el
// cableado limpio llega con el calendario sobre useCalendarViewQuery (PR #69 /
// tv-fe-calendario). Nota de vocabulario: 'missed' es derivado (sin persistencia,
// duda 4 de R12) y 'live' es telemetría de monitoring, no resultado — ninguno de
// los dos tendrá mutación; al cablear, este selector queda en planned/completed.
const STATUS_OPTIONS: CalendarSession['status'][] = ['planned', 'finished', 'missed', 'live'];

export function SessionDetailPanel() {
  const sessionId = useCalendarStore((s) => s.selectedSessionId);
  const session = useCalendarStore((s) => s.sessions.find((x) => x.id === s.selectedSessionId));
  const close = useCalendarStore((s) => s.selectSession);
  const remove = useCalendarStore((s) => s.removeSession);
  const update = useCalendarStore((s) => s.updateSession);

  const open = Boolean(sessionId && session);

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && close(null)}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/15 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[440px] flex-col overflow-hidden border-l border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] data-[state=open]:animate-in data-[state=open]:slide-in-from-right-2 outline-none"
          aria-describedby={undefined}
          data-component-id="CMP-R011.C001-CAL-SessionDetailPanel"
        >
          {session && (
            <DrawerInner
              session={session}
              onClose={() => close(null)}
              onRemove={remove}
              onUpdate={update}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface DrawerInnerProps {
  session: CalendarSession;
  onClose: () => void;
  onRemove: (id: string) => void;
  onUpdate: (id: string, patch: Partial<CalendarSession>) => void;
}

function DrawerInner({ session, onClose, onRemove, onUpdate }: DrawerInnerProps) {
  const meta = getActivityMeta(session.type);
  const date = parseISODate(session.date);

  return (
    <>
      <header
        className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-4"
        style={{
          background: `linear-gradient(180deg, ${meta.surface} 0%, var(--color-surface) 100%)`,
        }}
      >
        <div className="flex flex-1 flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-lg"
              style={{ background: meta.surface, color: meta.color }}
            >
              <ActivityIcon
                icon={meta.icon}
                customSportIcon={meta.customSportIcon}
                size={17}
                strokeWidth={2}
              />
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                {meta.label}
              </span>
              <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold leading-tight tracking-normal text-[color:var(--color-text-strong)]">
                {session.title}
              </Dialog.Title>
            </div>
          </div>
          <span className="text-xs capitalize text-[color:var(--color-text-muted)]">
            {longWeekday(date)} {date.getDate()} {monthName(date)} {date.getFullYear()}
          </span>
        </div>
        <Dialog.Close asChild>
          <button
            type="button"
            aria-label="Cerrar panel"
            className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <X size={16} strokeWidth={2} />
          </button>
        </Dialog.Close>
      </header>

      <div className="flex flex-1 flex-col gap-5 overflow-y-auto px-5 py-5">
        <section>
          <h3 className="mb-2 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Métricas
          </h3>
          <div className="grid grid-cols-2 gap-2">
            {session.metrics.distanceKm != null && (
              <Stat label="Distancia" value={formatDistance(session.metrics.distanceKm)} />
            )}
            {session.metrics.durationMin != null && (
              <Stat label="Duración" value={formatDuration(session.metrics.durationMin)} />
            )}
            {session.metrics.elevationM != null && (
              <Stat label="Desnivel" value={`${session.metrics.elevationM} m+`} />
            )}
            {session.metrics.intensityZone && (
              <Stat
                label="Zona"
                value={
                  <span
                    className="font-mono text-base font-bold"
                    style={{
                      color: zoneColor(session.metrics.intensityZone as IntensityZone),
                    }}
                  >
                    {session.metrics.intensityZone}
                  </span>
                }
              />
            )}
            {session.metrics.load?.cardiovascular != null && (
              <Stat label="Carga CV" value={String(session.metrics.load?.cardiovascular)} />
            )}
            {session.metrics.load?.neuromuscular != null && (
              <Stat label="Carga NM" value={String(session.metrics.load?.neuromuscular)} />
            )}
            {session.metrics.load?.metabolic != null && (
              <Stat label="Carga MET" value={String(session.metrics.load?.metabolic)} />
            )}
            {session.metrics.rpe != null && (
              <Stat label="RPE" value={`${session.metrics.rpe}/10`} />
            )}
            {session.metrics.laps && <Stat label="Bloques" value={session.metrics.laps} />}
            {session.metrics.paceLabel && <Stat label="Ritmo" value={session.metrics.paceLabel} />}
          </div>
        </section>

        {session.description && (
          <section>
            <h3 className="mb-2 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              Detalle
            </h3>
            <p className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-3 text-sm leading-normal text-[color:var(--color-text)]">
              {session.description}
            </p>
          </section>
        )}

        {session.location && (
          <section>
            <h3 className="mb-2 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
              Ubicación
            </h3>
            <p className="text-sm text-[color:var(--color-text)]">{session.location}</p>
          </section>
        )}

        <section>
          <h3 className="mb-2 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Estado
          </h3>
          <div className="grid grid-cols-2 gap-1.5">
            {STATUS_OPTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onUpdate(session.id, { status: s })}
                className={cn(
                  'rounded-md border px-2 py-1.5 text-xs font-medium transition outline-none',
                  session.status === s
                    ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                    : 'border-[color:var(--color-border-soft)] text-[color:var(--color-text)] hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
                  'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                )}
              >
                {statusLabel(s)}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h3 className="mb-2 font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Origen
          </h3>
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-2xs font-medium',
              session.source === 'siku' &&
                'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]',
              session.source === 'coach' &&
                'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]',
              session.source === 'plan' &&
                'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text)] border border-[color:var(--color-border)]',
              session.source === 'manual' &&
                'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] border border-[color:var(--color-border)]',
            )}
          >
            {session.source === 'siku'
              ? 'SIKU AI'
              : session.source === 'coach'
                ? 'Entrenador'
                : session.source === 'plan'
                  ? 'Plan'
                  : 'Manual'}
          </span>
        </section>
      </div>

      <footer className="flex items-center gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-3">
        <button
          type="button"
          onClick={() => onRemove(session.id)}
          className="flex h-9 items-center gap-1.5 rounded-md border border-[color-mix(in_oklch,var(--color-danger)_28%,transparent)] bg-[color-mix(in_oklch,var(--color-danger)_8%,transparent)] px-3 text-xs font-medium text-[color:var(--color-danger)] transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-[color:var(--color-danger)]"
        >
          <Trash2 size={13} strokeWidth={2} />
          Eliminar
        </button>
        <Button size="sm" className="ml-auto h-9" onClick={onClose}>
          Guardar
        </Button>
      </footer>
    </>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 px-2.5 py-2">
      <span className="font-mono text-3xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
        {label}
      </span>
      <span className="font-[family-name:var(--font-display)] text-base font-bold leading-tight text-[color:var(--color-text-strong)]">
        {value}
      </span>
    </div>
  );
}
