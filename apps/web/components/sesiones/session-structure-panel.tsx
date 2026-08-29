'use client';

// CMP-R012.C001-EDITOR-StructurePanel — panel derecho de la sesión.
// Cabecera (título + totales) + lista de SessionBlockCard + composer "añadir bloque".

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { selectTotals, useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { BlockKind } from '@/lib/data/session-editor-types';
import { formatAmount } from '@/lib/data/session-volume';
import { cn } from '@/lib/utils/cn';
import {
  AlertTriangle,
  ChevronDown,
  Copy,
  Download,
  PenLine,
  Plus,
  RefreshCcw,
  Rows3,
  Share2,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { SessionBlockCard } from './session-block-card';
import { KIND_PRESETS, blockKindLabel, nextBlockKind } from './session-block-kind-presets';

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
  const setRawText = useSessionEditorStore((s) => s.setRawText);
  const applyNotationText = useSessionEditorStore((s) => s.applyNotationText);
  const syncTextFromBlocks = useSessionEditorStore((s) => s.syncTextFromBlocks);
  const totals = useMemo(() => selectTotals(draft), [draft]);
  // Id del bloque recien creado desde el composer. Sirve para dos cosas que hacen que
  // «anadir» se note: llevar la vista hasta el y abrirle solo el formulario del primer
  // paso. Sin esto el bloque nace al fondo de una lista con scroll y el boton parece
  // no haber hecho nada.
  const [justCreatedId, setJustCreatedId] = useState<string | null>(null);
  const [mode, setMode] = useState<'visual' | 'text'>('visual');

  // El bloque nuevo nace al FONDO de una lista con scroll: sin esto, en una sesión con
  // cinco bloques el botón parece no haber hecho nada. `justCreatedId` se limpia después
  // para que un re-render posterior no vuelva a arrastrar la vista.
  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!justCreatedId) return;
    const el = listRef.current?.querySelector(`#block-card-${CSS.escape(justCreatedId)}`);
    // `scrollIntoView` no existe en todos los entornos donde este panel se monta
    // (jsdom no lo implementa). Sin esta comprobación un `TypeError` dentro de un
    // efecto tumba el árbol entero de React — y lo hacía en el primer test que
    // renderiza el panel, que es como se cuela un fallo así sin que se note.
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [justCreatedId]);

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

      {/*
        Las dos formas de escribir la sesión.

        Antes: dos rótulos EN MAYÚSCULAS a 10,5 px sobre una banda gris, sin nada que dijera
        qué hace cada uno. Dos palabras casi iguales («EDICIÓN VISUAL» / «EDICIÓN LIBRE») a
        las que había que entrarles para saber la diferencia.

        Ahora: icono + nombre en caja de oración, sobre la misma superficie que el panel. El
        icono es lo que distingue de un vistazo — bloques apilados frente a texto escrito— y
        el subrayado onyx de 2 px dice cuál está puesta. Sin banda gris: la pestaña activa se
        marca por la tinta y el subrayado, no pintando el fondo de otro color.
      */}
      <div
        role="tablist"
        aria-label="Forma de editar la sesión"
        className="flex gap-1 border-b border-[color:var(--color-border)] px-2"
      >
        {(
          [
            {
              id: 'visual' as const,
              label: 'Visual',
              hint: 'Bloques y pasos, con formularios',
              icon: Rows3,
              onClick: handleVisualMode,
            },
            {
              id: 'text' as const,
              label: 'Texto',
              hint: 'Escribir la sesión en notación, de corrido',
              icon: PenLine,
              onClick: handleTextMode,
            },
          ] satisfies ReadonlyArray<{
            id: 'visual' | 'text';
            label: string;
            hint: string;
            icon: typeof Rows3;
            onClick: () => void;
          }>
        ).map(({ id, label, hint, icon: Icon, onClick }) => {
          const activa = mode === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={activa}
              title={hint}
              onClick={onClick}
              className={cn(
                'group/tab -mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold outline-none transition-colors duration-150',
                // Foco: se OSCURECE el propio subrayado, no se añade un aro suelto alrededor.
                // Es la norma que puso Laurent, aplicada también aquí.
                'focus-visible:border-[color:var(--color-text-strong)] focus-visible:text-[color:var(--color-text-strong)]',
                activa
                  ? 'border-[color:var(--color-text-strong)] text-[color:var(--color-text-strong)]'
                  : 'border-transparent text-[color:var(--color-text-muted)] hover:border-[color:var(--color-border)] hover:text-[color:var(--color-text-strong)]',
              )}
            >
              <Icon
                className={cn(
                  'h-4 w-4 transition-opacity duration-150',
                  activa ? 'opacity-100' : 'opacity-60 group-hover/tab:opacity-100',
                )}
                aria-hidden
              />
              {label}
            </button>
          );
        })}
      </div>

      {mode === 'visual' ? (
        <>
          {/* Lista bloques */}
          <div ref={listRef} className="flex-1 overflow-y-auto p-3">
            <div className="flex flex-col gap-2">
              {draft.blocks.map((block, idx) => (
                <SessionBlockCard
                  key={block.id}
                  block={block}
                  index={idx}
                  total={draft.blocks.length}
                  autoStartStep={block.id === justCreatedId}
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

          {/* Composer de bloques — un solo gesto: crea el bloque y abre su formulario. */}
          <AddBlockComposer onCreated={setJustCreatedId} />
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

/**
 * Composer de bloques — la pieza que Laurent pidio cambiar con el HTML delante:
 * *«este bloque al apretar no deberia salir las fases de sesiones… deberia salir
 * directamente como hacer el bloque»*.
 *
 * Antes: un boton de borde punteado que, al pulsarlo, SUSTITUIA el pie del panel por una
 * rejilla de seis presets en dos grupos rotulados. Dos clics y una pantalla intermedia
 * para lo que se hace cinco veces seguidas, y el formulario del paso todavia a un tercer
 * clic dentro del bloque ya creado.
 *
 * Ahora: **un clic crea el bloque y abre su primer paso**. El tipo lo decide
 * `nextBlockKind` con la escalera de una sesion (calentamiento → principal → calma) y el
 * propio boton DICE cual va a crear antes de pulsarlo, asi que no sorprende. Los seis
 * tipos no se han quitado de ningun sitio: siguen enteros en el desplegable del caret de
 * al lado, y el tipo de un bloque ya creado se cambia desde su menu («Cambiar tipo»).
 *
 * El mas va en cuadro lima-suave y NO en lima plena: el lima pleno es de la accion
 * principal de la pantalla (Guardar la sesion), no de un afijo que se pulsa cinco veces.
 * Al pasar por encima si se enciende — es la unica pista de color de todo el pie.
 */
function AddBlockComposer({ onCreated }: { onCreated: (id: string) => void }) {
  const blocks = useSessionEditorStore((s) => s.draft.blocks);
  const addBlock = useSessionEditorStore((s) => s.addBlock);
  const [pickerOpen, setPickerOpen] = useState(false);
  const suggested = useMemo(() => nextBlockKind(blocks.map((b) => b.kind)), [blocks]);

  // `addBlock` no devuelve el id del bloque que acaba de crear (es un `set` de zustand),
  // asi que se lee del estado ya aplicado. `getState()` despues del `set` sincrono ve el
  // bloque nuevo; el hook de arriba todavia tendria el array viejo en esta pasada.
  const create = (kind: BlockKind) => {
    addBlock(kind);
    const creado = useSessionEditorStore.getState().draft.blocks.at(-1);
    if (creado) onCreated(creado.id);
    setPickerOpen(false);
  };

  return (
    <div className="border-t border-[color:var(--color-border)] p-3">
      <div className="flex items-stretch gap-1.5">
        <button
          type="button"
          onClick={() => create(suggested)}
          className="group/add flex min-w-0 flex-1 items-center gap-2.5 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-2 text-left outline-none transition-[border-color,background-color] duration-150 hover:border-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] focus-visible:border-[color:var(--color-text-strong)]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-on-primary)] transition-colors duration-150 group-hover/add:bg-[color:var(--color-primary)]">
            <Plus
              className="h-4 w-4 transition-transform duration-200 group-hover/add:rotate-90"
              aria-hidden
            />
          </span>
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-bold leading-none text-[color:var(--color-text-strong)]">
              Añadir bloque
            </span>
            <span className="truncate text-xs leading-none text-[color:var(--color-label)]">
              {blockKindLabel(suggested)} · el tipo se cambia dentro
            </span>
          </span>
        </button>

        <Popover open={pickerOpen} onOpenChange={setPickerOpen}>
          <PopoverTrigger asChild>
            <button
              type="button"
              aria-label="Elegir otro tipo de bloque"
              title="Elegir otro tipo de bloque"
              className="group/pick flex w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] outline-none transition-[border-color,background-color,color] duration-150 hover:border-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:border-[color:var(--color-text-strong)] data-[state=open]:border-[color:var(--color-text-strong)] data-[state=open]:bg-[color:var(--color-surface-muted)] data-[state=open]:text-[color:var(--color-text-strong)]"
            >
              <ChevronDown
                className="h-4 w-4 transition-transform duration-150 group-data-[state=open]/pick:rotate-180"
                aria-hidden
              />
            </button>
          </PopoverTrigger>
          <PopoverContent align="end" side="top" sideOffset={8} className="w-[290px] p-1.5">
            {(['fase', 'estructura'] as const).map((group) => (
              <div key={group} className="flex flex-col gap-0.5 pb-1">
                <p className="px-2 pb-0.5 pt-1.5 text-xs font-semibold text-[color:var(--color-label)]">
                  {group === 'fase' ? 'Fases de la sesión' : 'Estructura'}
                </p>
                {KIND_PRESETS.filter((preset) => preset.group === group).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => create(preset.id)}
                    className="flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2 py-1.5 text-left outline-none transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)] focus-visible:bg-[color:var(--color-surface-muted)]"
                  >
                    <span className="shrink-0 text-[color:var(--color-text-strong)]">
                      {preset.icon}
                    </span>
                    <span className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate text-sm font-semibold leading-none text-[color:var(--color-text-strong)]">
                        {preset.label}
                      </span>
                      <span className="truncate text-xs leading-none text-[color:var(--color-label)]">
                        {preset.hint}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            ))}
          </PopoverContent>
        </Popover>
      </div>
    </div>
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
