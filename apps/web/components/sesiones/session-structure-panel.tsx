'use client';

// CMP-R012.C001-EDITOR-StructurePanel — panel derecho de la sesión.
// Cabecera (título + totales) + lista de SessionBlockCard + composer "añadir bloque".

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { selectTotals, useSessionEditorStore } from '@/lib/data/session-editor-store';
import { formatAmount } from '@/lib/data/session-volume';
import { cn } from '@/lib/utils/cn';
import { AlertTriangle, ChevronDown, Copy, Download, Plus, RefreshCcw, Share2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { SessionBlockCard } from './session-block-card';
import { KIND_PRESETS } from './session-block-kind-presets';

function formatDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}'`;
  return `${h}h ${String(m).padStart(2, '0')}'`;
}

export function SessionStructurePanel({
  variant = 'standalone',
}: { variant?: 'standalone' | 'embedded' } = {}) {
  const draft = useSessionEditorStore((s) => s.draft);
  const addBlock = useSessionEditorStore((s) => s.addBlock);
  const setRawText = useSessionEditorStore((s) => s.setRawText);
  const applyNotationText = useSessionEditorStore((s) => s.applyNotationText);
  const syncTextFromBlocks = useSessionEditorStore((s) => s.syncTextFromBlocks);
  const totals = useMemo(() => selectTotals(draft), [draft]);
  const [addOpen, setAddOpen] = useState(false);
  const [mode, setMode] = useState<'visual' | 'text'>('visual');

  const handleVisualMode = () => {
    if (mode === 'text') {
      applyNotationText();
    }
    setMode('visual');
  };

  const handleTextMode = () => {
    if (mode === 'visual') {
      syncTextFromBlocks();
    }
    setMode('text');
  };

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
      {/* Cabecera · totales inline + menú de acciones */}
      <header className="flex items-center justify-between gap-3 border-b border-[color:var(--color-border)] px-4 py-2.5">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <Stat
            label={totals.volumeLabel}
            value={formatAmount(totals.volumeAmount, totals.volumeFamily)}
            accent="primary"
          />
          <span aria-hidden className="h-3 w-px bg-[color:var(--color-border)]" />
          <Stat label="Duración" value={formatDuration(totals.durationMin)} accent="accent" />
          <span aria-hidden className="h-3 w-px bg-[color:var(--color-border)]" />
          <Stat label="Carga estimada" value={String(totals.load)} accent="training" />
        </div>
        <StructureActionsDropdown />
      </header>

      <div className="flex border-b border-[color:var(--color-border)] px-2 bg-[color:var(--color-surface-muted)]">
        <button
          type="button"
          onClick={handleVisualMode}
          className={cn(
            'px-3 py-2 text-xs font-semibold border-b-2 outline-none transition-colors duration-150',
            mode === 'visual'
              ? 'border-[color:var(--color-text-strong)] text-[color:var(--color-text-strong)]'
              : 'border-transparent text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          EDICIÓN VISUAL
        </button>
        <button
          type="button"
          onClick={handleTextMode}
          className={cn(
            'px-3 py-2 text-xs font-semibold border-b-2 outline-none transition-colors duration-150',
            mode === 'text'
              ? 'border-[color:var(--color-text-strong)] text-[color:var(--color-text-strong)]'
              : 'border-transparent text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          EDICIÓN LIBRE
        </button>
      </div>

      {mode === 'visual' ? (
        <>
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
                  <p className="text-sm text-[color:var(--color-text-muted)]">
                    Tu sesión está vacía.
                  </p>
                  <p className="mt-1 text-xs text-[color:var(--color-text-faint)]">
                    Pídele a SIKU que la genere o añade un bloque manualmente.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Add block composer */}
          <div className="border-t border-[color:var(--color-border)] p-3">
            {addOpen ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <p className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
                    Añadir bloque
                  </p>
                  <button
                    type="button"
                    onClick={() => setAddOpen(false)}
                    className="rounded-full px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)] focus-visible:bg-[color:var(--color-surface)]"
                  >
                    Cancelar
                  </button>
                </div>

                {(['fase', 'estructura'] as const).map((group) => (
                  <div key={group} className="flex flex-col gap-1.5">
                    <p className="text-3xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
                      {group === 'fase' ? 'Fases de la sesión' : 'Estructura'}
                    </p>
                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                      {KIND_PRESETS.filter((preset) => preset.group === group).map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            addBlock(preset.id);
                            setAddOpen(false);
                          }}
                          title={preset.hint}
                          className={cn(
                            'group/preset flex items-center gap-2.5 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2.5 text-left',
                            'transition-[border-color,box-shadow] duration-150 outline-none',
                            'hover:border-[color:var(--color-text-strong)]',
                            'focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]',
                          )}
                        >
                          <span className="shrink-0 text-[color:var(--color-text-strong)]">
                            {preset.icon}
                          </span>
                          <span className="flex min-w-0 flex-col gap-0.5">
                            <span className="truncate text-xs font-bold leading-none text-[color:var(--color-text-strong)]">
                              {preset.label}
                            </span>
                            <span className="truncate text-2xs leading-none text-[color:var(--color-text-muted)]">
                              {preset.hint}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                // Al pasar por encima se marca el BORDE, no se enciende el fondo en lima: el
                // color de marca es para la acción principal de la pantalla (Guardar), no para
                // un afijo de "añadir" que se pulsa cinco veces seguidas. El foco sí conserva
                // el aro lima, que ahí es accesibilidad y no decoración.
                className="group/add flex w-full items-center justify-center gap-2 rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] px-3 py-2.5 text-xs font-bold text-[color:var(--color-text-muted)] outline-none transition-[border-color,color] duration-150 hover:border-[color:var(--color-text-strong)] hover:text-[color:var(--color-text-strong)] focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]"
              >
                <Plus
                  className="h-3.5 w-3.5 transition-transform duration-200 group-hover/add:rotate-90"
                  aria-hidden
                />
                Añadir bloque
              </button>
            )}
          </div>
        </>
      ) : (
        <div className="flex-1 p-3 flex flex-col gap-3 overflow-y-auto">
          {draft.validationIssues && draft.validationIssues.length > 0 && (
            <div className="shrink-0 rounded-[var(--radius-md)] border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
              <div className="mb-2 flex items-center gap-1.5 font-bold uppercase tracking-widest text-[10px]">
                <AlertTriangle className="h-3 w-3" />
                {draft.validationIssues.length} problemas en la sintaxis
              </div>
              <ul className="flex flex-col gap-1.5 list-none">
                {draft.validationIssues.map((issue, idx) => (
                  <li key={idx} className="flex items-baseline gap-2 leading-tight">
                    <span className="shrink-0 rounded bg-amber-500/20 px-1 py-0.5 text-[10px] font-mono font-medium">
                      {issue.path || 'SESIÓN'}
                    </span>
                    <span>{issue.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <textarea
            className="w-full flex-1 min-h-[300px] resize-none rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 text-sm font-mono text-[color:var(--color-text-strong)] outline-none placeholder-[color:var(--color-text-faint)] focus-visible:border-[color:var(--color-primary)] focus-visible:ring-1 focus-visible:ring-[color:var(--color-primary)]"
            placeholder="Escribe la sesión en formato texto..."
            value={draft.rawText || ''}
            onChange={(e) => {
              setRawText(e.target.value);
              applyNotationText(); // Automatically validate on change
            }}
          />
        </div>
      )}
    </section>
  );
}

interface StatProps {
  label: string;
  value: string;
  accent: 'primary' | 'accent' | 'training';
}

// Dropdown lateral derecho del header de la cabecera de la estructura.
// Acciones rápidas para la sesión completa: recalcular totales, duplicar
// sesión, exportar a PDF/FIT, compartir vía link.
function StructureActionsDropdown() {
  const items: ReadonlyArray<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    hint?: string;
  }> = [
    {
      id: 'recalc',
      label: 'Recalcular totales',
      icon: RefreshCcw,
      hint: 'Actualiza distancia · duración · Carga',
    },
    { id: 'duplicate', label: 'Duplicar sesión', icon: Copy },
    { id: 'export', label: 'Exportar (.pdf / .fit)', icon: Download },
    { id: 'share', label: 'Compartir enlace', icon: Share2 },
  ];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Más acciones de la estructura"
          title="Más acciones"
          className="group/more inline-flex h-8 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-xs font-medium text-[color:var(--color-text-muted)] outline-none transition-[border-color,background-color,color] duration-150 hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] data-[state=open]:border-[color:var(--color-primary)] data-[state=open]:bg-[color:var(--color-primary-soft)] data-[state=open]:text-[color:var(--color-text-strong)]"
        >
          <span>Acciones</span>
          <ChevronDown
            className="h-3.5 w-3.5 transition-transform duration-150 group-data-[state=open]/more:rotate-180"
            aria-hidden
          />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[240px] p-1">
        <ul role="menu" className="flex flex-col gap-0.5">
          {items.map(({ id, label, icon: Icon, hint }) => (
            <li key={id}>
              <button
                type="button"
                role="menuitem"
                className="group/menuitem flex w-full items-start gap-2.5 rounded-md px-2 py-1.5 text-left outline-none transition-colors duration-150 ease-out hover:bg-[color:var(--color-surface-muted)] focus-visible:bg-[color:var(--color-surface-muted)]"
              >
                <Icon
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--color-text-muted)] transition-colors group-hover/menuitem:text-[color:var(--color-text-strong)]"
                  aria-hidden
                />
                <span className="flex flex-col leading-tight">
                  <span className="text-xs font-medium text-[color:var(--color-text)]">
                    {label}
                  </span>
                  {hint && (
                    <span className="mt-0.5 text-2xs text-[color:var(--color-text-faint)]">
                      {hint}
                    </span>
                  )}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  );
}

function Stat({ label, value, accent }: StatProps) {
  return (
    <span className="flex items-baseline gap-1.5 leading-none">
      <span className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
        {label}
      </span>
      <span
        className={cn(
          'font-mono text-base font-bold tracking-tight',
          accent === 'primary' && 'text-[color:var(--color-text-strong)]',
          accent === 'accent' && 'text-[color:var(--color-olive)]',
          accent === 'training' && 'text-[color:var(--color-training)]',
        )}
      >
        {value}
      </span>
    </span>
  );
}
