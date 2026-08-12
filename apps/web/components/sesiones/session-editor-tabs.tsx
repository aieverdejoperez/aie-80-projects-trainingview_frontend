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
  Target,
  Trash2,
  Users,
} from 'lucide-react';

/**
 * Id del único `role="tabpanel"` del editor. Lo comparten todas las pastillas vía
 * `aria-controls` y lo pone el panel en `session-editor-view.tsx`.
 *
 * POR QUÉ ESTA BARRA NO USA `shared/ui/patterns/tab-bar.tsx` (todavía). No es por el
 * teclado —`TabBar` trae las flechas, Inicio y Fin igual que esto—, es por dónde vive el
 * panel. `TabBar` nombra el par con una convención: la pestaña es `${id}-tab-${key}` y su
 * panel `${id}-panel-${key}`, UNO por pestaña. Aquí hay un único panel con id fijo, y quien
 * lo pinta es `features/planning/sessions/components/session-editor-view.tsx`, que además lo
 * rotula con `aria-labelledby={`tab-${tab}`}`. Migrar sólo este archivo dejaría las siete
 * `aria-controls` apuntando a ids que no existen y al panel sin nombre accesible — la misma
 * promesa rota que se arregló al crear esta constante. Hay que cambiar los dos archivos en el
 * mismo movimiento (`{...tabPanelProps('session-editor', activeTab)}` en el panel).
 *
 * Y hay un segundo detalle que no se puede perder al migrar: el `onMouseDown` de más abajo
 * enfoca con `preventScroll` y sin él la página pega un brinco al cambiar de pestaña.
 * `TabBar` enfoca con `.focus()` a secas y no admite `onMouseDown` por pestaña.
 */
export const EDITOR_TABPANEL_ID = 'session-editor-tabpanel';

// Figma 18869:28288 — la fila de tabs son PASTILLAS blancas con borde y radio total
// (Social · Trayecto · Gráfica · Performance · Material), no pestañas con subrayado. En
// el diseño la estructura de la sesión es el cuerpo por defecto y no tiene pastilla; aquí
// se conservan `Resumen` y `Sesión` como pastillas iniciales para no dejar esas dos vistas
// inaccesibles. El chat de SIKU se abre desde la barra de prompt inferior, no desde aquí.
const TABS: ReadonlyArray<EditorTabDef & { icon: React.ReactNode }> = [
  {
    id: 'summary',
    label: 'Resumen',
    icon: <LayoutDashboard className="h-[13px] w-[13px]" aria-hidden />,
  },
  {
    id: 'training',
    label: 'Sesiones',
    icon: <Target className="h-[13px] w-[13px]" aria-hidden />,
  },
  {
    id: 'social',
    label: 'Social',
    icon: <Users className="h-[13px] w-[13px]" aria-hidden />,
  },
  {
    id: 'tracks',
    label: 'Trayecto',
    icon: <Route className="h-[13px] w-[13px]" aria-hidden />,
  },
  {
    id: 'chart',
    label: 'Gráfica',
    icon: <LineChart className="h-[13px] w-[13px]" aria-hidden />,
  },
  {
    id: 'performance',
    label: 'Performance',
    icon: <Activity className="h-[13px] w-[13px]" aria-hidden />,
  },
  {
    id: 'material',
    label: 'Material',
    icon: <Bike className="h-[13px] w-[13px]" aria-hidden />,
  },
];

export function SessionEditorTabs() {
  const active = useSessionEditorStore((s) => s.activeTab);
  const setActive = useSessionEditorStore((s) => s.setActiveTab);

  return (
    <div
      data-component-id="CMP-R012.C001-EDITOR-Tabs"
      className="relative flex shrink-0 items-start gap-2"
    >
      {/* La fila ENVUELVE en vez de scrollar en horizontal: dentro de la tarjeta (que va en
          `overflow-hidden`, y a ~60% de ancho cuando el chat está abierto) un scroller
          horizontal dejaba las últimas pastillas cortadas y sin forma de verlas. El `py-0.5`
          reserva sitio para el anillo de foco y la sombra, que antes se recortaban. */}
      <div
        role="tablist"
        aria-label="Secciones del editor de sesión"
        className="flex flex-wrap items-center gap-2 py-0.5"
      >
        {TABS.map((tab, index) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              // `type` explícito: sin él un <button> es `submit` y dentro de cualquier
              // formulario ancestro un cambio de pestaña acabaría enviándolo.
              type="button"
              role="tab"
              aria-selected={isActive}
              // Un único panel con id estable: antes cada tab apuntaba a `panel-<su-id>`,
              // así que 7 de las 8 referencias `aria-controls` no existían en el DOM.
              aria-controls={EDITOR_TABPANEL_ID}
              id={`tab-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setActive(tab.id as EditorTab)}
              // EL SALTO: al pulsar, el navegador enfoca el botón y desplaza el
              // contenedor scrolleable (el <main> de la app) para dejarlo entero a la
              // vista — la página daba un brinco hacia arriba. Se corta enfocando a mano
              // con `preventScroll`, que es exactamente para esto.
              onMouseDown={(e) => {
                e.preventDefault();
                e.currentTarget.focus({ preventScroll: true });
              }}
              // Tablist de verdad: flechas para moverse, Inicio/Fin a los extremos.
              onKeyDown={(e) => {
                let nextIndex: number | null = null;
                if (e.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
                else if (e.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
                else if (e.key === 'Home') nextIndex = 0;
                else if (e.key === 'End') nextIndex = TABS.length - 1;
                if (nextIndex === null) return;
                e.preventDefault();
                const next = TABS[nextIndex];
                if (!next) return;
                setActive(next.id as EditorTab);
                document.getElementById(`tab-${next.id}`)?.focus({ preventScroll: true });
              }}
              className={cn(
                // Misma pastilla que la fila de tabs del detalle de sesión del calendario
                // (components/planning/calendar/session-detail-panel.tsx): h-7, radio total,
                // activa en lima con texto onyx. OJO: allí el borde activo usa
                // `--color-accent-strong`, que NO existe en los tokens; aquí se usa
                // `--color-primary-deep` (#b2e000), el lima oscuro real del tema.
                // `transition-colors` y NO `transition-all`: con `all` se animaban también
                // ancho y alto, y como la pastilla activa cambiaba de grosor de letra, cada
                // clic la hacía crecer y encogerse. El peso ahora es el mismo en los dos
                // estados (lo que marca la selección es el lima), así que la pastilla no
                // cambia de tamaño y no puede recortarse ni desplazar a las vecinas.
                'group relative flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-extrabold outline-none transition-colors duration-150',
                isActive
                  ? 'border-[color:var(--color-primary-deep)] bg-[color:var(--color-accent)] text-[color:var(--color-on-primary)] shadow-2xs'
                  : // Hover neutro: gris, nunca lima.
                    'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
                'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]',
              )}
            >
              <span
                aria-hidden
                className={cn(
                  'inline-flex shrink-0',
                  isActive
                    ? 'text-[color:var(--color-text-strong)]'
                    : 'text-[color:var(--color-text-faint)]',
                )}
              >
                {tab.icon}
              </span>
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="ml-auto flex shrink-0 items-center gap-1 py-0.5">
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

