'use client';

import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';

// CMP-R06-FLOAT-NotifPanel — right-edge slide-over with notifications.

interface NotifPanelProps {
  open: boolean;
  onClose: () => void;
}

interface NotifItem {
  id: string;
  avatar: string;
  title: string;
  desc: string;
  time: string;
  unread?: boolean;
}

const TODAY: NotifItem[] = [
  {
    id: 'n1',
    avatar: '🏃',
    title: 'Has completado tu plan de hoy',
    desc: 'Run Z3 · 45min · 8.2km. Buena ejecución, 92% adherencia.',
    time: 'hace 25 min',
    unread: true,
  },
  {
    id: 'n2',
    avatar: '📊',
    title: 'Nuevo informe semanal disponible',
    desc: 'Tu coach ha compartido el análisis de la última semana.',
    time: 'hace 2 h',
    unread: true,
  },
  {
    id: 'n3',
    avatar: '💬',
    title: 'Sergi comentó en tu sesión',
    desc: '"Gran ritmo en Z3, mañana subimos intensidad."',
    time: 'hace 4 h',
  },
];

const YESTERDAY: NotifItem[] = [
  {
    id: 'n4',
    avatar: '🎯',
    title: 'Has alcanzado un hito',
    desc: '100 km acumulados en 7 días. Nuevo PR.',
    time: 'ayer',
  },
  {
    id: 'n5',
    avatar: '📱',
    title: 'Dispositivo Garmin sincronizado',
    desc: '24 actividades importadas.',
    time: 'ayer',
  },
];

export function NotifPanel({ open, onClose }: NotifPanelProps) {
  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-[105] bg-[rgba(15,23,42,0.42)] backdrop-blur-sm transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        role="button"
        tabIndex={-1}
        aria-label="Cerrar notificaciones"
      />
      <aside
        role="dialog"
        aria-label="Notificaciones"
        className={cn(
          'fixed bottom-0 right-0 top-0 z-[110] flex w-[400px] flex-col border-l border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-2xl transition-transform duration-300',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
        data-component-id="CMP-R06-FLOAT-NotifPanel"
      >
        <div className="flex items-center justify-between border-b border-[color:var(--color-border)] px-5 py-5">
          <h2 className="text-[17px] font-bold">Notificaciones</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]"
          >
            <Icon name="x" size={18} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <NotifGroup label="Hoy" items={TODAY} />
          <NotifGroup label="Ayer" items={YESTERDAY} />
        </div>
      </aside>
    </>
  );
}

function NotifGroup({ label, items }: { label: string; items: NotifItem[] }) {
  return (
    <div>
      <div className="px-3.5 pb-2 pt-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      {items.map((n) => (
        <div
          key={n.id}
          className={cn(
            'relative flex cursor-pointer gap-3 rounded-xl p-3 transition',
            n.unread
              ? 'bg-[color:var(--color-primary-soft)]'
              : 'hover:bg-[color:var(--color-surface-muted)]',
          )}
        >
          {n.unread && (
            <span
              className="absolute left-1 top-1/2 h-6 w-1 -translate-y-1/2 rounded-[2px] bg-[color:var(--color-primary)]"
              aria-hidden="true"
            />
          )}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[16px]">
            {n.avatar}
          </div>
          <div className="min-w-0 flex-1">
            <div className="mb-0.5 text-[13px] font-semibold leading-[1.3] text-[color:var(--color-text)]">
              {n.title}
            </div>
            <div className="text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
              {n.desc}
            </div>
            <div className="mt-1 font-mono text-[11px] text-[color:var(--color-text-faint)]">
              {n.time}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
