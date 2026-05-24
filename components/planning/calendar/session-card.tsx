'use client';

import { ActivityIcon } from '@/components/ui/sport-icon';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { CalendarSession, SessionStatus } from '@/lib/data/calendar-types';
import { formatDistance, formatDuration, getActivityMeta } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import { Sparkles, UserCog } from 'lucide-react';
import { SessionQuickActions } from './session-quick-actions';

interface SessionCardProps {
  session: CalendarSession;
  variant?: 'detailed' | 'inline' | 'pill';
  draggable?: boolean;
}

const STATUS_DOT: Record<SessionStatus, string> = {
  planned: 'var(--color-text-faint)',
  completed: 'var(--color-success)',
  missed: 'var(--color-danger)',
  live: 'var(--color-warn)',
};

const STATUS_LABEL: Record<SessionStatus, string> = {
  planned: 'Planificada',
  completed: 'Completada',
  missed: 'No realizada',
  live: 'En vivo',
};

export function SessionCard({ session, variant = 'detailed', draggable = true }: SessionCardProps) {
  const meta = getActivityMeta(session.type);
  const select = useCalendarStore((s) => s.selectSession);
  const selected = useCalendarStore((s) => s.selectedSessionId === session.id);

  const sub =
    session.metrics.distanceKm != null
      ? `${formatDistance(session.metrics.distanceKm)}${session.metrics.elevationM ? ` · ${session.metrics.elevationM} m+` : ''}`
      : session.metrics.laps
        ? session.metrics.laps
        : (session.description ?? '');

  const dur = session.metrics.durationMin ? formatDuration(session.metrics.durationMin) : null;

  const primaryMetric = formatPrimaryMetric(session);
  const loadMetric = formatLoadMetric(session);
  const durationFull = session.metrics.durationMin
    ? formatDurationHMS(session.metrics.durationMin)
    : null;

  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.setData('text/x-session-id', session.id);
    e.dataTransfer.effectAllowed = 'move';
    document.body.dataset.dragging = 'session';
  };
  const handleDragEnd = () => {
    delete document.body.dataset.dragging;
  };

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={() => select(session.id)}
        draggable={draggable}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className={cn(
          'group flex w-full items-center gap-1.5 truncate rounded-md px-1.5 py-1 text-left text-[10.5px] font-medium leading-tight transition outline-none',
          'hover:brightness-95 focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
          selected && 'ring-2 ring-[color:var(--color-primary)]',
        )}
        style={{
          background: meta.surface,
          color: meta.color,
          borderLeft: `2px solid ${meta.color}`,
        }}
        data-component-id="CMP-R011.C001-CAL-SessionPill"
        title={`${session.title} · ${STATUS_LABEL[session.status]}`}
      >
        <ActivityIcon
          icon={meta.icon}
          customSportIcon={meta.customSportIcon}
          size={11}
          className="shrink-0"
          strokeWidth={2.25}
        />
        <span className="truncate">{session.title}</span>
        {session.status !== 'planned' && (
          <span
            className="ml-auto h-1.5 w-1.5 shrink-0 rounded-full"
            style={{ background: STATUS_DOT[session.status] }}
            aria-label={STATUS_LABEL[session.status]}
          />
        )}
      </button>
    );
  }

  if (variant === 'inline') {
    return (
      <button
        type="button"
        onClick={() => select(session.id)}
        draggable={draggable}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        className={cn(
          'group flex w-full items-center gap-2 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-2.5 py-2 text-left transition outline-none',
          'hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
          'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
          selected &&
            'border-[color:var(--color-primary)] ring-2 ring-[color:var(--color-primary-soft)]',
        )}
        data-component-id="CMP-R011.C001-CAL-SessionInline"
      >
        <span
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md"
          style={{ background: meta.surface, color: meta.color }}
        >
          <ActivityIcon
            icon={meta.icon}
            customSportIcon={meta.customSportIcon}
            size={12}
            strokeWidth={2}
          />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-[12px] font-medium text-[color:var(--color-text-strong)]">
              {session.title}
            </span>
            <SourceBadge source={session.source} compact />
          </div>
          {sub && (
            <span className="truncate text-[10.5px] text-[color:var(--color-text-muted)]">
              {sub}
            </span>
          )}
        </div>
        {dur && (
          <span className="shrink-0 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
            {dur}
          </span>
        )}
        <StatusDot status={session.status} />
      </button>
    );
  }

  // detailed (default) — layout compacto: icono grande a la izquierda, 3 líneas
  // de stats a la derecha (distancia, tiempo, carga). Sin título.
  return (
    <div className="group/card relative">
      <button
        type="button"
        onClick={() => select(session.id)}
        draggable={draggable}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        title={`${session.title} · ${STATUS_LABEL[session.status]}`}
        aria-label={`${session.title}${primaryMetric ? ` · ${primaryMetric}` : ''}${durationFull ? ` · ${durationFull}` : ''}${loadMetric ? ` · ${loadMetric}` : ''}`}
        className={cn(
          'relative flex w-full items-stretch gap-1.5 overflow-hidden rounded-lg border bg-[color:var(--color-surface)] py-1 pl-1 pr-1 text-left transition outline-none',
          'border-[color:var(--color-border-soft)] hover:border-[color:var(--color-border)] hover:shadow-[var(--shadow-sm)]',
          'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
          selected &&
            'border-[color:var(--color-primary)] ring-2 ring-[color:var(--color-primary-soft)]',
          session.status === 'completed' && 'opacity-95',
          session.status === 'missed' && 'opacity-70',
        )}
        style={{ borderLeftColor: meta.color, borderLeftWidth: '3px' }}
        data-component-id="CMP-R011.C001-CAL-SessionCard"
        data-session-type={session.type}
        data-session-status={session.status}
      >
        {/* Icono — fill vertical (self-stretch a la altura completa del contenido
            de la card; ancho fijo equivalente para mantener forma cuadrada). */}
        <span
          className="flex w-[52px] shrink-0 items-center justify-center self-stretch rounded-md"
          style={{ background: meta.surface, color: meta.color }}
        >
          <ActivityIcon
            icon={meta.icon}
            customSportIcon={meta.customSportIcon}
            fill
            size={22}
            strokeWidth={2.25}
          />
        </span>

        {/* 3 líneas: distancia · tiempo · carga + indicadores */}
        <div className="flex min-w-0 flex-1 flex-col justify-center leading-[1.15]">
          <span className="truncate text-[11px] font-semibold tabular-nums text-[color:var(--color-text-strong)]">
            {primaryMetric ?? '—'}
          </span>
          <span className="truncate font-mono text-[10px] text-[color:var(--color-text-muted)]">
            {durationFull ?? '—'}
          </span>
          <span className="flex items-center gap-1 overflow-hidden">
            <span className="truncate font-mono text-[9.5px] text-[color:var(--color-text-faint)]">
              {loadMetric ?? '—'}
            </span>
            {session.metrics.intensityZone && (
              <span
                className="shrink-0 rounded px-1 font-mono text-[9px] font-semibold uppercase leading-tight"
                style={{ background: meta.surface, color: meta.color }}
              >
                {session.metrics.intensityZone}
              </span>
            )}
            <span className="ml-auto flex shrink-0 items-center gap-0.5">
              <SourceBadge source={session.source} compact />
              {session.status !== 'planned' && (
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ background: STATUS_DOT[session.status] }}
                  aria-label={STATUS_LABEL[session.status]}
                  title={STATUS_LABEL[session.status]}
                />
              )}
            </span>
          </span>
        </div>
      </button>
      <SessionQuickActions session={session} />
    </div>
  );
}

// Métrica principal (línea 1): distancia formateada · si no, laps · si no, primer
// fragmento descriptivo (ej. "12 ejercicios").
function formatPrimaryMetric(session: CalendarSession): string | null {
  const m = session.metrics;
  if (m.distanceKm != null && m.distanceKm > 0) return formatDistance(m.distanceKm);
  if (m.laps) return m.laps;
  if (session.description) {
    // Captura "12 ejercicios", "6×400", "3 series" del comienzo de la descripción.
    const match = session.description.match(/^(\d+(?:[×x]\d+)?\s*\S+)/);
    if (match?.[1]) return match[1];
  }
  return null;
}

// Línea 2: tiempo en h:mm:ss para alinear con convención deportiva.
function formatDurationHMS(min: number): string {
  if (!min || min < 0) return '0:00:00';
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${h}:${String(m).padStart(2, '0')}:00`;
}

// Línea 3: carga compacta. Prioridad TSS (mostrado como "Uds") → RPE → kcal.
// La zona se muestra como pill aparte, no se incluye aquí.
function formatLoadMetric(session: CalendarSession): string | null {
  const m = session.metrics;
  if (m.tss != null && m.tss > 0) return `${Math.round(m.tss)} Uds`;
  if (m.rpe != null) return `RPE ${m.rpe}`;
  if (m.calories != null) return `${m.calories} kcal`;
  return null;
}

function StatusDot({ status }: { status: SessionStatus }) {
  if (status === 'planned') return null;
  return (
    <span
      className="h-2 w-2 shrink-0 rounded-full"
      style={{ background: STATUS_DOT[status] }}
      aria-label={STATUS_LABEL[status]}
      title={STATUS_LABEL[status]}
    />
  );
}

function SourceBadge({
  source,
  compact = false,
}: {
  source: CalendarSession['source'];
  compact?: boolean;
}) {
  if (source === 'manual' || source === 'plan') return null;
  const Icon = source === 'siku' ? Sparkles : UserCog;
  const color = source === 'siku' ? 'var(--color-accent)' : 'var(--color-primary)';
  const bg = source === 'siku' ? 'var(--color-accent-soft)' : 'var(--color-primary-soft)';
  if (compact) {
    return (
      <span
        className="flex h-3.5 w-3.5 items-center justify-center rounded-sm"
        style={{ background: bg, color }}
        title={source === 'siku' ? 'Generada por SIKU AI' : 'Asignada por entrenador'}
        aria-label={source === 'siku' ? 'SIKU' : 'Coach'}
      >
        <Icon size={9} strokeWidth={2.25} />
      </span>
    );
  }
  return (
    <span
      className="flex items-center gap-1 rounded-full px-1.5 py-0.5 font-mono text-[9.5px] font-semibold"
      style={{ background: bg, color }}
    >
      <Icon size={10} strokeWidth={2} />
      {source === 'siku' ? 'SIKU' : 'COACH'}
    </span>
  );
}
