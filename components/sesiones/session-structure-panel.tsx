'use client';

// CMP-R012.C001-EDITOR-StructurePanel — panel derecho de la sesión.
// Cabecera (título + totales) + lista de SessionBlockCard + composer "añadir bloque".

import {
  CircleDashed,
  Coffee,
  Flame,
  ListChecks,
  Plus,
  Repeat2,
  StickyNote,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { selectTotals, useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { BlockKind } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import { SessionBlockCard } from './session-block-card';

const KIND_PRESETS: ReadonlyArray<{ id: BlockKind; label: string; icon: React.ReactNode }> = [
  { id: 'warmup', label: 'Calentamiento', icon: <Flame className="h-3.5 w-3.5" aria-hidden /> },
  { id: 'mainset', label: 'Bloque principal', icon: <ListChecks className="h-3.5 w-3.5" aria-hidden /> },
  { id: 'block', label: 'Bloques múltiples', icon: <Repeat2 className="h-3.5 w-3.5" aria-hidden /> },
  { id: 'cooldown', label: 'Vuelta a la calma', icon: <CircleDashed className="h-3.5 w-3.5" aria-hidden /> },
  { id: 'rest', label: 'Descanso', icon: <Coffee className="h-3.5 w-3.5" aria-hidden /> },
  { id: 'notes', label: 'Notas / Resumen', icon: <StickyNote className="h-3.5 w-3.5" aria-hidden /> },
];

function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}'`;
  return `${h}h ${String(m).padStart(2, '0')}'`;
}

function formatDistance(m: number): string {
  if (m >= 1000) return `${(m / 1000).toFixed(1).replace('.0', '')}km`;
  return `${m}m`;
}

export function SessionStructurePanel({
  variant = 'standalone',
}: { variant?: 'standalone' | 'embedded' } = {}) {
  const draft = useSessionEditorStore((s) => s.draft);
  const totals = useMemo(() => selectTotals(draft), [draft]);
  const [addOpen, setAddOpen] = useState(false);

  return (
    <section
      data-component-id="CMP-R012.C001-EDITOR-StructurePanel"
      aria-label="Estructura de la sesión"
      className={cn(
        'flex h-full min-h-0 flex-col',
        variant === 'standalone' &&
          'rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]',
      )}
    >
      {/* Cabecera · totales inline */}
      <header className="border-b border-[color:var(--color-border)] px-4 py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <Stat label="Distancia" value={formatDistance(totals.distanceM)} accent="primary" />
          <span aria-hidden className="h-3 w-px bg-[color:var(--color-border)]" />
          <Stat label="Duración" value={formatDuration(totals.durationMin)} accent="accent" />
          <span aria-hidden className="h-3 w-px bg-[color:var(--color-border)]" />
          <Stat label="TSS estimado" value={String(totals.tss)} accent="training" />
        </div>
      </header>

      {/* Lista bloques */}
      <div className="flex-1 overflow-y-auto p-3">
        <div className="flex flex-col gap-2">
          {draft.blocks.map((block, idx) => (
            <SessionBlockCard
              key={block.id}
              block={block}
              index={idx}
              total={draft.blocks.length}
            />
          ))}

          {draft.blocks.length === 0 && (
            <div className="rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] py-10 text-center">
              <p className="text-[13px] text-[color:var(--color-text-muted)]">
                Tu sesión está vacía.
              </p>
              <p className="mt-1 text-[12px] text-[color:var(--color-text-faint)]">
                Pídele a SIKU que la genere o añade un bloque manualmente.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Add block composer */}
      <div className="border-t border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3">
        {addOpen ? (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                Añadir bloque
              </p>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Cancelar"
                className="rounded-full px-2 py-0.5 text-[11px] text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text)] focus-visible:bg-[color:var(--color-surface)]"
              >
                Cancelar
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {KIND_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className={cn(
                    'group/preset flex items-center gap-1.5 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-2 text-[11.5px] text-[color:var(--color-text)]',
                    'transition-[transform,border-color,background-color,color] duration-150 outline-none',
                    'hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-primary)]',
                    'focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]',
                    'active:scale-[0.97]',
                  )}
                >
                  <span className="text-[color:var(--color-text-muted)] transition-colors group-hover/preset:text-[color:var(--color-primary)]">
                    {p.icon}
                  </span>
                  <span className="truncate">{p.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="group/add flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-[12px] font-medium text-[color:var(--color-text-muted)] outline-none transition-[transform,border-color,background-color,color] duration-150 hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] hover:text-[color:var(--color-primary)] focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)] active:scale-[0.99]"
          >
            <Plus
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover/add:rotate-90"
              aria-hidden
            />
            Añadir bloque
          </button>
        )}
      </div>
    </section>
  );
}

interface StatProps {
  label: string;
  value: string;
  accent: 'primary' | 'accent' | 'training';
}

function Stat({ label, value, accent }: StatProps) {
  return (
    <span className="flex items-baseline gap-1.5 leading-none">
      <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
        {label}
      </span>
      <span
        className={cn(
          'font-mono text-[14px] font-bold tracking-tight',
          accent === 'primary' && 'text-[color:var(--color-primary)]',
          accent === 'accent' && 'text-[color:var(--color-accent)]',
          accent === 'training' && 'text-[color:var(--color-training)]',
        )}
      >
        {value}
      </span>
    </span>
  );
}
