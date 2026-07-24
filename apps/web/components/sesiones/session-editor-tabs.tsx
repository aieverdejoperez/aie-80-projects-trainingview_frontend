'use client';

// CMP-R012.C001-EDITOR-Tabs — barra de tabs principal del editor.
// Training | Activity | Exercises | Tracks | Report.
// Patrón: pestañas con underline animado + activeBox token primary.
// Kebab overflow menu al final con acciones del editor (restablecer, duplicar, exportar, eliminar).

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { EditorTab, EditorTabDef } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import {
  Activity,
  Bike,
  Copy,
  Download,
  LayoutDashboard,
  LineChart,
  MoreHorizontal,
  RotateCcw,
  Route,
  Sparkles,
  Target,
  Trash2,
  Users,
} from 'lucide-react';

const TABS: ReadonlyArray<EditorTabDef & { icon: React.ReactNode }> = [
  {
    id: 'summary', // "Resumen"
    label: 'Resumen',
    icon: <LayoutDashboard className="h-4 w-4" aria-hidden />,
  },
  {
    id: 'siku', // "Siku"
    label: 'Siku',
    icon: <Sparkles className="h-4 w-4" aria-hidden />,
  },
  {
    id: 'training', // "Sesiones" (Bloques)
    label: 'Sesiones',
    icon: <Target className="h-4 w-4" aria-hidden />,
  },
  {
    id: 'social', // "Social"
    label: 'Social',
    icon: <Users className="h-4 w-4" aria-hidden />,
  },
  {
    id: 'tracks', // "Trayecto"
    label: 'Trayecto',
    icon: <Route className="h-4 w-4" aria-hidden />,
  },
  {
    id: 'chart', // "Gráfica"
    label: 'Gráfica',
    icon: <LineChart className="h-4 w-4" aria-hidden />,
  },
  {
    id: 'performance', // "Performance"
    label: 'Performance',
    icon: <Activity className="h-4 w-4" aria-hidden />,
  },
  {
    id: 'material', // "Material"
    label: 'Material',
    icon: <Bike className="h-4 w-4" aria-hidden />,
  },
];

export function SessionEditorTabs() {
  const active = useSessionEditorStore((s) => s.activeTab);
  const setActive = useSessionEditorStore((s) => s.setActiveTab);

  return (
    <div
      data-component-id="CMP-R012.C001-EDITOR-Tabs"
      className="relative flex items-end border-b border-[color:var(--color-border)] mb-4"
    >
      <div
        role="tablist"
        aria-label="Secciones del editor de sesión"
        className="flex items-end gap-2 overflow-x-auto no-scrollbar"
      >
        {TABS.map((tab) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              role="tab"
              aria-selected={isActive}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(tab.id as EditorTab)}
              className={cn(
                'group relative flex items-center gap-1.5 rounded-t-[var(--radius-md)] px-3 py-2.5 text-xs font-semibold uppercase tracking-wider outline-none transition-colors',
                isActive
                  ? 'text-[color:var(--color-text-strong)]'
                  : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]/50',
                'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)] focus-visible:ring-offset-1',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'inline-flex transition-[opacity,transform] duration-200',
                  isActive ? 'opacity-100' : 'opacity-50 group-hover:opacity-80',
                )}
              >
                {tab.icon}
              </span>
              <span>{tab.label}</span>
              {/* Underline animado · slide horizontal entre tabs */}
              <span
                aria-hidden
                className={cn(
                  'pointer-events-none absolute inset-x-3 -bottom-px h-[2px] origin-center rounded-full bg-[color:var(--color-text-strong)] transition-[transform,opacity] duration-300 ease-out',
                  isActive
                    ? 'scale-x-100 opacity-100'
                    : 'scale-x-0 opacity-0 group-hover:scale-x-60 group-hover:opacity-40',
                )}
              />
            </button>
          );
        })}
      </div>

      <div className="ml-auto flex items-center gap-1 px-1.5 pb-1.5">
        <SessionActionsMenu />
      </div>
    </div>
  );
}

function SessionActionsMenu() {
  const reset = useSessionEditorStore((s) => s.resetBlocks);
  const items: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    onSelect: () => void;
    danger?: boolean;
    hint?: string;
  }> = [
    {
      id: 'reset',
      label: 'Restablecer a versión SIKU',
      icon: RotateCcw,
      onSelect: () => reset(),
      hint: 'Descarta los cambios manuales',
    },
    {
      id: 'duplicate',
      label: 'Duplicar sesión',
      icon: Copy,
      onSelect: () => {},
    },
    {
      id: 'export',
      label: 'Exportar (.tcx / .fit)',
      icon: Download,
      onSelect: () => {},
    },
    {
      id: 'delete',
      label: 'Eliminar sesión',
      icon: Trash2,
      onSelect: () => {},
      danger: true,
    },
  ];

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Más acciones de la sesión"
          title="Más acciones"
          className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] outline-none transition-colors duration-150 ease-out hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] data-[state=open]:bg-[color:var(--color-surface-muted)] data-[state=open]:text-[color:var(--color-text-strong)]"
        >
          <MoreHorizontal className="h-4 w-4" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={6} className="w-[240px] p-1">
        <ul role="menu" className="flex flex-col">
          {items.map(({ id, label, icon: Icon, onSelect, danger, hint }) => (
            <li key={id} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={onSelect}
                className={cn(
                  'group/menuitem flex w-full items-start gap-2.5 rounded-md px-2 py-1.5 text-left outline-none transition-colors duration-150 ease-out',
                  danger
                    ? 'text-[color:var(--color-text)] hover:bg-[color:var(--color-danger)]/10 hover:text-[color:var(--color-danger)] focus-visible:bg-[color:var(--color-danger)]/10 focus-visible:text-[color:var(--color-danger)]'
                    : 'text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)] focus-visible:bg-[color:var(--color-surface-muted)]',
                )}
              >
                <Icon
                  className={cn(
                    'mt-0.5 h-3.5 w-3.5 shrink-0 transition-colors',
                    danger
                      ? 'text-[color:var(--color-text-muted)] group-hover/menuitem:text-[color:var(--color-danger)] group-focus-visible/menuitem:text-[color:var(--color-danger)]'
                      : 'text-[color:var(--color-text-muted)]',
                  )}
                  aria-hidden
                />
                <span className="flex flex-col leading-tight">
                  <span className="text-xs font-medium">{label}</span>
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
