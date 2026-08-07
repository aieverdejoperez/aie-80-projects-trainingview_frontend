'use client';

// CMP-R012.C001-EDITOR-BlockTree — renderer fiel al PROMPT_ENTRENAMIENTOS V6 · v2.
//
// Modelo: árbol jerárquico de 5 niveles (• ◦ ▪ - ›) con sangrías incrementales
// (16px/nivel) + guías verticales 1.5px sólidas. Cada línea tipo `exercise` se
// renderiza con chips ordenados según la sintaxis V6:
//   [Multiplicador] [Volumen] | [Estilo] | [Tipo] | [Zona] | [Material] | [Descanso] | [Ritmo]
//
// Mejoras v2 (post diagnóstico ui-review + design:design-critique + idea-darwin):
//   M1 · Connector lines visibles + indent escalado (resuelve H1+H2)
//   M2 · Collapse por nodo con chevron ghost + grid-rows animation (resuelve H3)
//   M3 · Index serial en variaciones consecutivas (resuelve H4)
//   M4 · Totales calculados auto cuando hay multiplicador (resuelve H5)
//   M5 · Hover row affordance (resuelve H6)
//   M6 · Rhythm vertical entre top-level children (resuelve H8)
//
// Tokens-only · cumple THEME_TOKEN_COMPLIANCE · respeta prefers-reduced-motion.

import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type {
  V6ExerciseNode,
  V6InfoPrefix,
  V6Level,
  V6RestMode,
} from '@/lib/data/session-editor-types';
import { computeTotalMeters, formatMeters, parseMeters } from '@/lib/data/session-volume';
import { cn } from '@/lib/utils/cn';
import { RepeatRail, type WorkLineVM, WorkSep, WorkSet } from '@/shared/session-format';
import { getZoneColorInfo } from '@/shared/ui';
import * as Popover from '@radix-ui/react-popover';
import {
  ChevronDown,
  Layers,
  Minus,
  Plus,
  Repeat,
  Sparkles,
  StickyNote,
  Waves,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { forwardRef, useState } from 'react';

// ─── Símbolo y color por nivel jerárquico (V6 §3.2) ────────────────
const LEVEL_SYMBOL: Record<V6Level, string> = {
  1: '•',
  2: '◦',
  3: '▪',
  4: '–',
  5: '›',
};

const LEVEL_LABEL: Record<V6Level, string> = {
  1: 'Bloque principal',
  2: 'Sub-bloque · serie',
  3: 'Información asociada',
  4: 'Detalle de rango',
  5: 'Nota técnica',
};

// ─── Color de zona · TOKENS OFICIALES, no una escala propia ────────
//
// Aquí había una escala "cool → warm" inventada en OKLCH que NO es la de la app:
//   Z1 hue 235 (azul) · Z2 hue 195 (cian) · Z3 hue 130 (verde) · Z4 hue 60 · Z5 hue 25
// mientras que `theme.css` define Z1 verde, Z2 ámbar, Z3 naranja, Z4 rojo y Z5 morado.
// Consecuencia: el MISMO Z3 salía naranja en el calendario y verde aquí. El color de
// zona es el canal más rápido de lectura de la app; si miente, miente en lo que más se
// mira. Ahora sale de `getZoneColorInfo`, que es la única fuente.
//
// Y ya no hay Z0: el vocabulario de la app son CINCO zonas, Z1-Z5. Lo que era Z0
// (recuperación) es Z1, que es exactamente como se llama Z1 en el tema.

/**
 * Zona: relleno SÓLIDO del color de la zona con tinta onyx, igual que en el cuerpo
 * (`WorkLine`) y que en el Figma. Antes la cabecera usaba un tinte al 22 % con anillo
 * y el cuerpo el color pleno: el mismo Z2 se veía de dos maneras en la misma tarjeta.
 */
function resolveZone(zone: string) {
  const info = getZoneColorInfo(zone);
  return { fg: 'var(--color-text-strong)', bg: info.token, ring: 'transparent' };
}

const STYLE_HUE: Record<string, string> = {
  Crol: 'oklch(60% 0.08 235)',
  Esp: 'oklch(58% 0.10 195)',
  Bra: 'oklch(54% 0.12 295)',
  Mar: 'oklch(60% 0.14 45)',
  Estilos: 'oklch(56% 0.10 280)',
  PiesCrol: 'oklch(60% 0.08 215)',
  PiesEsp: 'oklch(58% 0.09 200)',
  PiesBra: 'oklch(54% 0.10 290)',
  PiesMar: 'oklch(60% 0.12 50)',
  Sub: 'oklch(48% 0.12 270)',
};

function splitStyleAndMaterial(raw: string): {
  strokes: string[];
  embeddedMaterial: string[];
} {
  const tokens = raw.split('+').map((t) => t.trim());
  const strokes: string[] = [];
  const embeddedMaterial: string[] = [];
  for (const t of tokens) {
    if (STYLE_HUE[t]) strokes.push(t);
    else embeddedMaterial.push(t);
  }
  return { strokes, embeddedMaterial };
}

/**
 * Icono por prefijo de info-line.
 *
 * El tipo es `Partial<Record<…>>` A PROPÓSITO: aunque `V6InfoPrefix` sea una unión cerrada,
 * los nodos llegan de datos (fixtures, store, bloques generados por SIKU) y ahí puede venir
 * cualquier cadena. Tipándolo como `Record` completo, TypeScript daba por hecho que el
 * acceso siempre devuelve un componente, y un prefijo inesperado devolvía `undefined`:
 * React recibía `<undefined />` y tiraba la pantalla entera con "Element type is invalid".
 * Con `Partial`, el compilador obliga a resolver el caso ausente en cada uso.
 */
const INFO_ICON: Partial<Record<V6InfoPrefix, React.ComponentType<{ className?: string }>>> = {
  Variación: Layers,
  Patrón: Repeat,
  'Patrón progresivo': Repeat,
  Nota: StickyNote,
  'Bucle continuo': Waves,
};

// ─── M3 · Index serial en grupos de Variación consecutivos ─────────

/**
 * Devuelve el índice (1-based) de un nodo dentro del grupo de hermanos
 * `info Variación` consecutivos. Si no aplica, devuelve null.
 */
function variationSerialIndex(
  node: V6ExerciseNode,
  siblings: ReadonlyArray<V6ExerciseNode>,
): { index: number; total: number } | null {
  if (node.kind !== 'info' || node.prefix !== 'Variación') return null;
  // Solo numerar si hay 2+ variaciones consecutivas en el grupo
  const variationSiblings = siblings.filter((s) => s.kind === 'info' && s.prefix === 'Variación');
  if (variationSiblings.length < 2) return null;
  const index = variationSiblings.findIndex((s) => s.id === node.id) + 1;
  return { index, total: variationSiblings.length };
}

// ─── Editors inline · popovers para edición manual sin chat ────────

/** Wrapper popover compartido para todos los editors de chip. */
function EditPopover({
  trigger,
  children,
  align = 'center',
  width = 220,
}: {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  width?: number;
}) {
  return (
    <Popover.Root>
      <Popover.Trigger asChild>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align={align}
          sideOffset={6}
          className="z-50 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-2 shadow-[var(--shadow-lg)]"
          style={{ minWidth: width }}
        >
          {children}
          <Popover.Arrow className="fill-[color:var(--color-border)]" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

/** Editor de Zona · las CINCO zonas del tema (Z1-Z5). Z0 no existe en la app. */
function ZoneEditor({
  current,
  onChange,
}: {
  current: string;
  onChange: (zone: string) => void;
}) {
  const ZONES: Array<{ id: string; label: string }> = [
    { id: 'Z1', label: 'Suave · conv.' },
    { id: 'Z2', label: 'Aeróbico fondo' },
    { id: 'Z3', label: 'Tempo' },
    { id: 'Z4', label: 'Umbral' },
    { id: 'Z5', label: 'VO2max' },
  ];
  const baseCurrent = (current.match(/Z\d/) ?? [''])[0];
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
        Zona de intensidad
      </p>
      <div className="grid grid-cols-3 gap-1">
        {ZONES.map((z) => {
          const c = resolveZone(z.id);
          const active = baseCurrent === z.id;
          return (
            <button
              key={z.id}
              type="button"
              onClick={() => onChange(z.id)}
              className={cn(
                'flex flex-col items-start gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors duration-100',
                'hover:brightness-95 focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]',
                active &&
                  'ring-2 ring-[color:var(--color-primary)] ring-offset-1 ring-offset-[color:var(--color-surface)]',
              )}
              style={{
                backgroundColor: c.bg,
                color: c.fg,
                boxShadow: `inset 0 0 0 1px ${c.ring}`,
              }}
            >
              <span className="font-mono text-xs font-bold tabular-nums">{z.id}</span>
              <span className="text-3xs font-medium opacity-80">{z.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Editor numérico genérico · usado para Volumen y Multiplicador. */
function NumberStepperEditor({
  label,
  current,
  unit,
  step = 1,
  min = 1,
  max = 9999,
  onChange,
}: {
  label: string;
  current: string;
  unit: string;
  step?: number;
  min?: number;
  max?: number;
  onChange: (value: string) => void;
}) {
  const numericMatch = current.match(/^(\d+(?:\.\d+)?)/);
  const initialNumber = numericMatch ? Number.parseFloat(numericMatch[1]!) : min;
  const [value, setValue] = useState<number>(initialNumber);
  const commit = (v: number) => {
    const clamped = Math.max(min, Math.min(max, v));
    setValue(clamped);
    onChange(`${clamped}${unit}`);
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
        {label}
      </p>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => commit(value - step)}
          aria-label="Disminuir"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[color:var(--color-border)] text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          <Minus className="h-3.5 w-3.5" aria-hidden />
        </button>
        <div className="flex flex-1 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] focus-within:border-[color:var(--color-primary)] focus-within:ring-2 focus-within:ring-[color:var(--color-primary-soft)]">
          <input
            type="number"
            value={value}
            min={min}
            max={max}
            onChange={(e) => commit(Number.parseFloat(e.target.value) || min)}
            className="w-full bg-transparent px-2 py-1.5 text-right font-mono text-base font-semibold tabular-nums text-[color:var(--color-text-strong)] outline-none"
          />
          <span className="px-2 font-mono text-2xs font-medium text-[color:var(--color-text-muted)]">
            {unit}
          </span>
        </div>
        <button
          type="button"
          onClick={() => commit(value + step)}
          aria-label="Aumentar"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[color:var(--color-border)] text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** Editor de descanso · toggle d./c. + valor en seg/min. */
function RestEditor({
  current,
  onChange,
}: {
  current: { mode: V6RestMode; value: string };
  onChange: (rest: { mode: V6RestMode; value: string }) => void;
}) {
  const [mode, setMode] = useState<V6RestMode>(current.mode);
  const [value, setValue] = useState(current.value);
  const commit = (next: { mode?: V6RestMode; value?: string }) => {
    const m = next.mode ?? mode;
    const v = next.value ?? value;
    if (next.mode !== undefined) setMode(next.mode);
    if (next.value !== undefined) setValue(next.value);
    onChange({ mode: m, value: v });
  };
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
        Descanso
      </p>
      <div className="flex gap-1 rounded-md bg-[color:var(--color-surface-muted)] p-0.5">
        {(['d', 'c'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => commit({ mode: m })}
            className={cn(
              'flex-1 rounded-sm px-2 py-1 font-mono text-2xs font-semibold transition-colors',
              mode === m
                ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-[var(--shadow-sm)]'
                : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
            )}
            title={m === 'd' ? 'Descanso pasivo' : 'Ciclo (trabajo+descanso)'}
          >
            {m}./
          </button>
        ))}
      </div>
      <input
        type="text"
        value={value}
        onChange={(e) => commit({ value: e.target.value })}
        placeholder="30''  o  1'30''"
        className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-center font-mono text-sm font-semibold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
      />
      <p className="px-1 text-2xs text-[color:var(--color-text-faint)]">
        Formato: <code className="font-mono">30''</code> · <code className="font-mono">1'</code> ·{' '}
        <code className="font-mono">1'30''</code>
      </p>
    </div>
  );
}

/** Editor de ritmo objetivo · texto libre con hint de formato. */
function PaceEditor({
  current,
  onChange,
}: {
  current: string;
  onChange: (pace: string) => void;
}) {
  const [value, setValue] = useState(current);
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
        Ritmo objetivo
      </p>
      <input
        type="text"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          onChange(e.target.value);
        }}
        placeholder="1'35/100"
        className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-center font-mono text-sm font-semibold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
      />
      <p className="px-1 text-2xs text-[color:var(--color-text-faint)]">
        Formato: <code className="font-mono">1'35/100</code> ·{' '}
        <code className="font-mono">3:05-3:10</code>
      </p>
    </div>
  );
}

// ─── Componentes átomos ────────────────────────────────────────────

function HierarchySymbol({ level }: { level: V6Level }) {
  return (
    <span
      aria-hidden
      title={LEVEL_LABEL[level]}
      className={cn(
        'inline-flex h-5 w-3 shrink-0 items-center justify-center font-mono leading-none select-none',
        level === 1 && 'text-md text-[color:var(--color-text-strong)]',
        level === 2 && 'text-sm text-[color:var(--color-text)]',
        level === 3 && 'text-xs text-[color:var(--color-text-muted)]',
        level === 4 && 'text-xs text-[color:var(--color-text-faint)]',
        level === 5 && 'text-xs text-[color:var(--color-text-faint)]',
      )}
    >
      {LEVEL_SYMBOL[level]}
    </span>
  );
}

function CollapseToggle({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={open ? 'Contraer subnodo' : 'Expandir subnodo'}
      aria-expanded={open}
      className="flex h-5 w-4 shrink-0 items-center justify-center rounded-sm text-[color:var(--color-text-faint)] opacity-50 transition-[opacity,background-color,color] duration-150 group-hover/line:opacity-100 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)] data-[state=collapsed]:opacity-100 data-[state=collapsed]:text-[color:var(--color-text-muted)]"
      data-state={open ? 'expanded' : 'collapsed'}
    >
      <ChevronDown
        className={cn(
          'h-3 w-3 transition-transform duration-200 ease-out motion-reduce:transition-none',
          !open && '-rotate-90',
        )}
        aria-hidden
      />
    </button>
  );
}

/**
 * Repeticiones del bloque. Es la MISMA pastilla negra que el carril del árbol pinta para
 * las repeticiones de un nodo (Figma 19520-16): el dato es el mismo, así que se ve igual.
 * Antes era una pastilla gris idéntica a la del total calculado, o sea que "3x" y
 * "= 1.35km" —un dato que escribes y otro que la app deduce— pesaban lo mismo.
 */
function MultiplierChip({ value }: { value: string }) {
  return (
    <span className="inline-flex h-[17px] shrink-0 items-center rounded-[5px] bg-[color:var(--color-text-strong)] px-2 text-[11px] font-black leading-none text-[color:var(--color-surface)]">
      {value.toLowerCase()}
    </span>
  );
}

function RangeTag({ value }: { value: string }) {
  return (
    <span className="shrink-0 text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
      {value}
    </span>
  );
}

function VolumeText({ value }: { value: string }) {
  return (
    <span className="shrink-0 text-[13px] font-bold leading-4 text-[color:var(--color-text-strong)]">
      {value}
    </span>
  );
}

/** Slot canónico V6 — reserva min-width aunque el campo esté vacío.
 *  Permite alineación vertical de columnas entre filas hermanas. */
function CanonSlot({
  width,
  align = 'left',
  children,
}: {
  width: number;
  align?: 'left' | 'right' | 'center';
  children?: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        'inline-flex h-5 shrink-0 items-center',
        align === 'right' && 'justify-end',
        align === 'center' && 'justify-center',
      )}
      style={{ minWidth: `${width}px` }}
    >
      {children}
    </span>
  );
}

/** Pipe vertical V6 (separador entre grupos canónicos · §10.1). */
function GroupPipe() {
  return <span aria-hidden className="mx-0.5 h-3.5 w-px shrink-0 bg-[color:var(--color-border)]" />;
}

/** Marca el slot de Zona como "no especificada" para mantener la columna. */
function ZonePlaceholder() {
  return (
    <span
      aria-label="Zona no especificada"
      title="Zona no especificada"
      className="inline-flex h-5 min-w-[30px] shrink-0 items-center justify-center rounded-md border border-dashed border-[color:var(--color-border-soft)] font-mono text-2xs font-medium text-[color:var(--color-text-faint)]"
    >
      —
    </span>
  );
}

/**
 * Estilo de nado. TEXTO gris, como en el Figma y como ya lo pinta el cuerpo — no una
 * pastilla teñida con un color propio por estilo. Cinco colores de estilo compitiendo con
 * el color de ZONA, que es el único que de verdad hay que leer de un vistazo, convertían
 * la barra en un semáforo sin significado.
 */
function StyleChip({ name }: { name: string }) {
  return (
    <span className="shrink-0 text-xs font-medium text-[color:var(--color-text-muted)]">
      {name}
    </span>
  );
}

/**
 * Matiz de la serie (Suave · Tec · Prog · Sprint). En el Figma es TEXTO gris al lado
 * del estilo, no una pastilla de color: aquí llevaba cuatro `oklch()` escritos a mano
 * que no son de ninguna paleta de la app y competían con el color de zona, que es el
 * que de verdad hay que leer.
 */
function TypeBadge({ value }: { value: string }) {
  return (
    <span className="shrink-0 text-xs font-medium text-[color:var(--color-text-muted)]">
      {value}
    </span>
  );
}

/**
 * Zona. La misma pastilla que el cuerpo: color SÓLIDO del token de zona y tinta oscura
 * encima. La cabecera la pintaba al 22 % con un aro, así que el mismo Z3 salía fuerte
 * dentro del bloque y lavado en su cabecera.
 */
function ZoneChip({ zone }: { zone: string }) {
  const info = getZoneColorInfo(zone);
  return (
    <span
      className="flex h-4 shrink-0 items-center rounded-[5px] px-2 text-[11px] font-black leading-none text-[color:var(--color-text-strong)]"
      style={{ backgroundColor: info.token }}
      title={`Intensidad ${zone}`}
    >
      {zone}
    </span>
  );
}

/** Material (palas, pull, tabla). Mismo tratamiento que el estilo: texto, no pastilla. */
function MaterialChip({ name }: { name: string }) {
  return (
    <span className="shrink-0 text-xs font-medium text-[color:var(--color-text-muted)]">
      {name}
    </span>
  );
}

/**
 * Descanso: `d./1'`, en texto. Llevaba un reloj de 12 px y un `min-width` de 60 que abría
 * un hueco muerto cuando el valor era corto; el cuerpo ya lo escribe así y se entiende.
 */
function RestTag({ mode, value }: { mode: 'd' | 'c'; value: string }) {
  return (
    <span
      className="shrink-0 text-xs font-black text-[color:var(--color-text-strong)]"
      title={mode === 'd' ? 'Descanso pasivo entre repeticiones' : 'Ciclo (trabajo + descanso)'}
    >
      {mode}./{value}
    </span>
  );
}

/** Ritmo objetivo. Texto: el lima está reservado a la acción principal, no a un dato. */
function PaceTag({ value }: { value: string }) {
  return (
    <span
      className="shrink-0 text-xs font-medium tabular-nums text-[color:var(--color-text-muted)]"
      title="Ritmo objetivo"
    >
      {value}
    </span>
  );
}

/**
 * Volumen total CALCULADO. Se queda en gris y sin pastilla a propósito: es lo único de la
 * barra que la app deduce y tú no escribes, así que no puede competir con los datos que sí
 * has puesto.
 */
function TotalChip({ value }: { value: string }) {
  return (
    <span
      className="shrink-0 text-[13px] font-semibold leading-4 tabular-nums text-[color:var(--color-text-muted)]"
      title="Volumen total calculado del subnodo"
    >
      = {value}
    </span>
  );
}

function SerialIndexChip({ index, total }: { index: number; total: number }) {
  return (
    <span
      className="inline-flex h-5 min-w-[30px] items-center justify-center rounded-full bg-[color:var(--color-primary-soft)] px-1.5 font-mono text-2xs font-bold tabular-nums tracking-tight text-[color:var(--color-text-strong)]"
      title={`Variación ${index} de ${total}`}
    >
      {index}/{total}
    </span>
  );
}

// ─── Aplanado del árbol para CSS Grid global ──────────────────────

interface FlatRow {
  node: V6ExerciseNode;
  depth: number; // 0-based (level 1 → depth 0)
  hasChildren: boolean;
  isOpen: boolean;
  serialIndex: { index: number; total: number } | null;
  totalMeters: number | null;
  ancestorBranches: number[]; // depths donde un ancestor sigue teniendo siblings → pintar guía vertical
  isLastChild: boolean;
}

function flattenTree(
  nodes: ReadonlyArray<V6ExerciseNode>,
  expandedMap: Record<string, boolean>,
  depth = 0,
  ancestorBranches: number[] = [],
  out: FlatRow[] = [],
): FlatRow[] {
  nodes.forEach((node, i) => {
    const isLastChild = i === nodes.length - 1;
    const hasChildren = !!(node.children && node.children.length > 0);
    const isOpen = expandedMap[node.id] !== false;
    const serialIndex = variationSerialIndex(node, nodes);
    let totalMeters: number | null = null;
    if (node.multiplier || hasChildren) {
      const t = computeTotalMeters(node);
      if (t > 0 && t !== parseMeters(node.volume)) totalMeters = t;
    }
    out.push({
      node,
      depth,
      hasChildren,
      isOpen,
      serialIndex,
      totalMeters,
      ancestorBranches: [...ancestorBranches],
      isLastChild,
    });
    if (hasChildren && isOpen) {
      const nextAncestors = isLastChild ? ancestorBranches : [...ancestorBranches, depth];
      flattenTree(node.children!, expandedMap, depth + 1, nextAncestors, out);
    }
  });
  return out;
}

// ─── Gutter cell · indent + connector lines + chevron ─────────────

const INDENT_PX = 12;

function GutterCell({
  row,
  onToggle,
}: {
  row: FlatRow;
  onToggle: () => void;
}) {
  const { depth, ancestorBranches, isLastChild, hasChildren, isOpen, node } = row;
  const paddingLeft = depth * INDENT_PX;

  return (
    <div
      className="relative flex h-5 items-center"
      style={{ paddingLeft: `${paddingLeft + 14}px` }}
    >
      {/* Guías verticales de ancestors que siguen teniendo siblings */}
      {ancestorBranches.map((d) => (
        <span
          key={d}
          aria-hidden
          className="pointer-events-none absolute top-0 bottom-0 w-px bg-[color:var(--color-border)]"
          style={{ left: `${d * INDENT_PX + 6}px` }}
        />
      ))}
      {/* Guía vertical del padre directo · medio si soy último child, completo si no */}
      {depth > 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute w-px bg-[color:var(--color-border)]"
          style={{
            left: `${(depth - 1) * INDENT_PX + 6}px`,
            top: 0,
            bottom: isLastChild ? 'auto' : 0,
            height: isLastChild ? '10px' : undefined,
          }}
        />
      )}
      {/* Brazo horizontal padre→hijo */}
      {depth > 0 && (
        <span
          aria-hidden
          className="pointer-events-none absolute h-px bg-[color:var(--color-border)]"
          style={{
            left: `${(depth - 1) * INDENT_PX + 6}px`,
            top: '10px',
            width: `${INDENT_PX - 2}px`,
          }}
        />
      )}
      {/* Chevron toggle · solo si tiene children */}
      {hasChildren ? (
        <button
          type="button"
          onClick={onToggle}
          aria-label={isOpen ? 'Contraer subnodo' : 'Expandir subnodo'}
          aria-expanded={isOpen}
          className="absolute flex h-4 w-4 items-center justify-center rounded-sm bg-[color:var(--color-surface)] text-[color:var(--color-text-faint)] opacity-60 transition-[opacity,background-color,color] duration-150 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color:var(--color-primary)]"
          style={{ left: `${paddingLeft}px` }}
        >
          <ChevronDown
            className={cn(
              'h-3 w-3 transition-transform duration-200 ease-out motion-reduce:transition-none',
              !isOpen && '-rotate-90',
            )}
            aria-hidden
          />
        </button>
      ) : null}
    </div>
  );
}

// ─── Row renderer · 13 cells dentro del grid global vía subgrid ────

// Anchos fijos en TODAS las columnas → simetría auténtica entre bloques.
// Compactos para caber en panel ~520px sin scroll horizontal.
// Sin símbolos jerárquicos · gutter solo aloja chevron + indent guides (depth × 12 + 14).
// ORDEN CANÓNICO (shared/session-format, derivado de ejemplos.txt):
//   volumen → detalle → intención → zona → DESCANSO → MATERIAL → ritmo
// El material iba ANTES del descanso, y la fuente lo escribe siempre después:
//   `6x50m | Tec | Z1A | d./20" | Aletas |`   `10x100m | Z3A | d./20" | Pull - Palas - Tuba |`
const TREE_GRID_COLUMNS = '32px 44px 26px 40px 48px 0px 2px 28px 2px 54px 50px 64px 1fr 50px';
//   gutter range mult vol style type | zone | rest material pace _ total

/** Wrapper clickable que añade ring + cursor al chip cuando es editable.
 *  Usa forwardRef para que Radix Popover.Trigger asChild reenvíe correctamente
 *  ref + onClick + data-state + aria-expanded. */
const EditableChip = forwardRef<
  HTMLButtonElement,
  { children: React.ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>
>(function EditableChip({ children, className, ...props }, ref) {
  return (
    <button
      ref={ref}
      type="button"
      title="Editar (click)"
      {...props}
      className={cn(
        'inline-flex items-center rounded-md outline-none transition-shadow duration-100 hover:ring-2 hover:ring-[color:var(--color-primary-soft)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)] data-[state=open]:ring-2 data-[state=open]:ring-[color:var(--color-primary)]',
        className,
      )}
    >
      {children}
    </button>
  );
});

function ExerciseRowCells({
  row,
  blockId,
  onToggle,
}: {
  row: FlatRow;
  blockId: string;
  onToggle: () => void;
}) {
  const updateNodeField = useSessionEditorStore((s) => s.updateNodeField);
  const setField = (patch: Partial<V6ExerciseNode>) => updateNodeField(blockId, row.node.id, patch);
  const { node, hasChildren, isOpen, serialIndex, totalMeters } = row;
  const totalChip = totalMeters != null && totalMeters > 0 ? formatMeters(totalMeters) : null;

  if (node.kind === 'info') {
    // `??` sobre el resultado del mapa, no sobre `node.prefix`: el fallback tiene que
    // cubrir también el prefijo que existe pero no está en el catálogo.
    const Icon = (node.prefix ? INFO_ICON[node.prefix] : undefined) ?? Sparkles;
    return (
      <div
        role="treeitem"
        aria-level={node.level}
        aria-expanded={hasChildren ? isOpen : undefined}
        className="group/line col-span-full grid grid-cols-subgrid items-center rounded-sm py-0.5 transition-colors duration-100 hover:bg-[color:var(--color-surface-muted)]/40"
      >
        <GutterCell row={row} onToggle={onToggle} />
        {/* Info-line: icon + serial + prefix + text → spanning desde col 2 hasta el final */}
        <div className="col-[2/-2] flex items-center gap-1.5 text-xs leading-snug">
          <Icon className="h-3.5 w-3.5 shrink-0 text-[color:var(--color-text-faint)]" aria-hidden />
          {serialIndex && <SerialIndexChip index={serialIndex.index} total={serialIndex.total} />}
          <span className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
            {node.prefix}:
          </span>
          {node.text && (
            <span className="font-mono text-xs text-[color:var(--color-text)]">{node.text}</span>
          )}
        </div>
        <div className="flex justify-end">{totalChip && <TotalChip value={totalChip} />}</div>
      </div>
    );
  }

  const styleParts = node.style ? splitStyleAndMaterial(node.style) : null;
  const allMaterial = [...(styleParts?.embeddedMaterial ?? []), ...(node.material ?? [])];

  return (
    <div
      role="treeitem"
      aria-level={node.level}
      aria-expanded={hasChildren ? isOpen : undefined}
      className="group/line col-span-full grid grid-cols-subgrid items-center rounded-sm py-0.5 transition-colors duration-100 hover:bg-[color:var(--color-surface-muted)]/40"
    >
      <GutterCell row={row} onToggle={onToggle} />
      {/* range · no editable */}
      <div className="flex items-center">{node.text && <RangeTag value={node.text} />}</div>
      {/* mult · editable */}
      <div className="flex items-center justify-center">
        {node.multiplier && (
          <EditPopover
            width={200}
            trigger={
              <EditableChip>
                <MultiplierChip value={node.multiplier} />
              </EditableChip>
            }
          >
            <NumberStepperEditor
              label="Multiplicador (repeticiones)"
              current={node.multiplier}
              unit="x"
              min={1}
              max={50}
              onChange={(v) => setField({ multiplier: v })}
            />
          </EditPopover>
        )}
      </div>
      {/* volume · editable */}
      <div className="flex items-center">
        {node.volume && (
          <EditPopover
            width={220}
            trigger={
              <EditableChip>
                <VolumeText value={node.volume} />
              </EditableChip>
            }
          >
            <NumberStepperEditor
              label={node.volume.endsWith('m') ? 'Volumen (metros)' : 'Volumen (tiempo)'}
              current={node.volume}
              unit={node.volume.endsWith('m') ? 'm' : node.volume.includes("''") ? "''" : "'"}
              step={node.volume.endsWith('m') ? 25 : 10}
              min={1}
              max={node.volume.endsWith('m') ? 5000 : 600}
              onChange={(v) => setField({ volume: v })}
            />
          </EditPopover>
        )}
      </div>
      {/* style · no editable por ahora */}
      <div className="flex items-center gap-1">
        {styleParts?.strokes.map((s) => (
          <StyleChip key={s} name={s} />
        ))}
      </div>
      {/* type */}
      <div className="flex items-center">
        {node.exerciseType && <TypeBadge value={node.exerciseType} />}
      </div>
      {/* pipe1 */}
      <div className="flex items-center justify-center">
        <GroupPipe />
      </div>
      {/* zone · editable */}
      <div className="flex items-center justify-center">
        {node.zone && (
          <EditPopover
            width={240}
            trigger={
              <EditableChip>
                <ZoneChip zone={node.zone} />
              </EditableChip>
            }
          >
            <ZoneEditor current={node.zone} onChange={(v) => setField({ zone: v })} />
          </EditPopover>
        )}
      </div>
      {/* pipe2 */}
      <div className="flex items-center justify-center">
        <GroupPipe />
      </div>
      {/* rest · editable — va ANTES del material, como en la fuente */}
      <div className="flex items-center">
        {node.rest && (
          <EditPopover
            width={220}
            trigger={
              <EditableChip>
                <RestTag mode={node.rest.mode} value={node.rest.value} />
              </EditableChip>
            }
          >
            <RestEditor current={node.rest} onChange={(v) => setField({ rest: v })} />
          </EditPopover>
        )}
      </div>
      {/* material · no editable por ahora */}
      <div className="flex items-center gap-1">
        {allMaterial.map((m) => (
          <MaterialChip key={m} name={m} />
        ))}
      </div>
      {/* pace · editable */}
      <div className="flex items-center">
        {node.pace && (
          <EditPopover
            width={220}
            trigger={
              <EditableChip>
                <PaceTag value={node.pace} />
              </EditableChip>
            }
          >
            <PaceEditor current={node.pace} onChange={(v) => setField({ pace: v })} />
          </EditPopover>
        )}
      </div>
      {/* spacer */}
      <div />
      {/* total · no editable (calculado) */}
      <div className="flex items-center justify-end pr-2">
        {totalChip && <TotalChip value={totalChip} />}
      </div>
    </div>
  );
}

/**
 * BlockHeaderRow — renderiza el primer nodo level-1 como una fila interactiva
 * con los mismos chips editables que el árbol del body. Se usa dentro de la
 * cabecera del SessionBlockCard como sustituto del label de texto.
 */
export function BlockHeaderRow({
  blockId,
  node,
  hideRepeat = false,
}: {
  blockId: string;
  node: V6ExerciseNode;
  /**
   * Con el bloque DESPLEGADO, la repetición y su descanso se pintan en el carril vertical
   * de la izquierda del cuerpo (Figma 19520-16), así que aquí sobran: dicho arriba y al
   * lado sería el mismo dato dos veces.
   */
  hideRepeat?: boolean;
}) {
  const updateNodeField = useSessionEditorStore((s) => s.updateNodeField);
  const setField = (patch: Partial<V6ExerciseNode>) => updateNodeField(blockId, node.id, patch);

  if (node.kind === 'info') {
    // `??` sobre el resultado del mapa, no sobre `node.prefix`: el fallback tiene que
    // cubrir también el prefijo que existe pero no está en el catálogo.
    const Icon = (node.prefix ? INFO_ICON[node.prefix] : undefined) ?? Sparkles;
    return (
      <div className="flex flex-1 items-center gap-1.5 text-xs text-[color:var(--color-text-strong)]">
        <Icon className="h-3.5 w-3.5 shrink-0 text-[color:var(--color-text-faint)]" aria-hidden />
        <span className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
          {node.prefix}:
        </span>
        {node.text && <span className="font-mono text-xs">{node.text}</span>}
      </div>
    );
  }

  const styleParts = node.style ? splitStyleAndMaterial(node.style) : null;
  const allMaterial = [...(styleParts?.embeddedMaterial ?? []), ...(node.material ?? [])];
  const total = computeTotalMeters(node);
  const totalChip = total > 0 && total !== parseMeters(node.volume) ? formatMeters(total) : null;

  return (
    // Misma LÍNEA que el cuerpo: cantidad · técnica · zona · descanso, separados por el
    // mismo `|` y en el orden canónico de `shared/session-format`. Antes la cabecera
    // apilaba nueve pastillas de colores sin separadores y con el material DETRÁS de la
    // zona, así que la barra que resume el bloque y las filas que lo componen —el mismo
    // dato— se leían de dos maneras distintas dentro de la misma tarjeta.
    <div className="flex flex-1 flex-wrap items-center gap-[7px]">
      {/* Cantidad: repeticiones y volumen van JUNTOS y sin separador porque son una sola
          cifra (`12x` `100m` = 12×100m), aunque cada mitad se edite por su lado. */}
      {(node.text || (node.multiplier && !hideRepeat) || node.volume) && (
        <span className="flex shrink-0 items-center gap-1.5">
          {node.text && <RangeTag value={node.text} />}
          {node.multiplier && !hideRepeat && (
            <EditPopover
              width={200}
              trigger={
                <EditableChip>
                  <MultiplierChip value={node.multiplier} />
                </EditableChip>
              }
            >
              <NumberStepperEditor
                label="Multiplicador (repeticiones)"
                current={node.multiplier}
                unit="x"
                min={1}
                max={50}
                onChange={(v) => setField({ multiplier: v })}
              />
            </EditPopover>
          )}
          {node.volume && (
            <EditPopover
              width={220}
              trigger={
                <EditableChip>
                  <VolumeText value={node.volume} />
                </EditableChip>
              }
            >
              <NumberStepperEditor
                label={node.volume.endsWith('m') ? 'Volumen (metros)' : 'Volumen (tiempo)'}
                current={node.volume}
                unit={node.volume.endsWith('m') ? 'm' : node.volume.includes("''") ? "''" : "'"}
                step={node.volume.endsWith('m') ? 25 : 10}
                min={1}
                max={node.volume.endsWith('m') ? 5000 : 600}
                onChange={(v) => setField({ volume: v })}
              />
            </EditPopover>
          )}
        </span>
      )}

      {/* Técnica: estilo, tipo y material, en ese orden y como un solo bloque de texto. */}
      {(styleParts?.strokes.length || node.exerciseType || allMaterial.length > 0) && (
        <>
          <WorkSep />
          <span className="flex min-w-0 items-center gap-1.5">
            {styleParts?.strokes.map((stroke) => (
              <StyleChip key={stroke} name={stroke} />
            ))}
            {node.exerciseType && <TypeBadge value={node.exerciseType} />}
            {allMaterial.map((material) => (
              <MaterialChip key={material} name={material} />
            ))}
          </span>
        </>
      )}

      {node.zone && (
        <>
          <WorkSep />
          <EditPopover
            width={240}
            trigger={
              <EditableChip>
                <ZoneChip zone={node.zone} />
              </EditableChip>
            }
          >
            <ZoneEditor current={node.zone} onChange={(v) => setField({ zone: v })} />
          </EditPopover>
        </>
      )}

      {node.rest && !hideRepeat && (
        <>
          <WorkSep />
          <EditPopover
            width={220}
            trigger={
              <EditableChip>
                <RestTag mode={node.rest.mode} value={node.rest.value} />
              </EditableChip>
            }
          >
            <RestEditor current={node.rest} onChange={(v) => setField({ rest: v })} />
          </EditPopover>
        </>
      )}

      {node.pace && (
        <>
          <WorkSep />
          <EditPopover
            width={220}
            trigger={
              <EditableChip>
                <PaceTag value={node.pace} />
              </EditableChip>
            }
          >
            <PaceEditor current={node.pace} onChange={(v) => setField({ pace: v })} />
          </EditPopover>
        </>
      )}

      {totalChip && (
        <span className="ml-auto shrink-0 pl-2">
          <TotalChip value={totalChip} />
        </span>
      )}
    </div>
  );
}

/**
 * Un nodo V6 traducido al lenguaje de la biblioteca.
 *
 * El editor tenía su propio idioma —una rejilla de catorce columnas con conectores de
 * árbol, tuberías y un chip por campo— y la biblioteca otro. Mismo dato, dos formas de
 * leerlo, y ninguna reconocible desde la otra. Aquí se traduce al de la biblioteca, que
 * es el que el entrenador ya sabe leer.
 *
 * `4×100m` sale de multiplicador + volumen; `Pull - Palas` de estilo, tipo y material
 * juntos, en ese orden (el canónico de `shared/session-format`); el ritmo objetivo viaja
 * al `title`, igual que la biblioteca hace con FC y RPE: está, pero no ensucia la línea.
 */
function toWorkLine(node: V6ExerciseNode): WorkLineVM {
  const amount = [node.multiplier?.replace(/x$/i, '×'), node.volume].filter(Boolean).join('');
  const note = [node.style, node.exerciseType, ...(node.material ?? [])]
    .filter(Boolean)
    .join(' - ');
  const zoneInfo = node.zone ? getZoneColorInfo(node.zone) : null;
  return {
    id: node.id,
    // Un nodo de info (`[1º-4º]`, `(2 Crol / 2 Esp)`) no tiene volumen: su texto ES la
    // cantidad, que es exactamente como lo pinta la biblioteca en una variante.
    amount: amount || node.text || '',
    note: note || undefined,
    zone: node.zone,
    zoneColor: zoneInfo?.token,
    // El descanso de un nodo que REPITE es el descanso ENTRE repeticiones, y ese vive en
    // el carril. Escribirlo también en la línea lo decía dos veces seguidas —"4x d./30''"
    // en el carril y "| d./30''" en la línea— como si fueran dos descansos distintos.
    rest: node.multiplier || !node.rest ? undefined : `${node.rest.mode}./${node.rest.value}`,
    // El ritmo se VE. Viajaba al `title` como las métricas finas de la biblioteca, pero
    // aquí no es un extra: el entrenador lo ha escrito y sin él la serie no se ejecuta.
    pace: node.pace,
  };
}

/** ¿Este nodo es una VARIACIÓN por repetición? Van en la caja hundida de su serie. */
function isVariant(node: V6ExerciseNode): boolean {
  return node.kind === 'info' || Boolean(node.text?.startsWith('['));
}

/**
 * Un nodo y lo que cuelga de él, con el MISMO lenguaje que la biblioteca:
 * carril de repetición a la izquierda + línea densa, y las variaciones en su caja.
 *
 * El carril NO desaparece cuando el nodo no repite: se queda vacío. Es lo que mantiene
 * alineadas todas las filas del nivel — quitarlo descuelga la serie suelta de sus
 * hermanas que sí repiten.
 */
function TreeNode({
  node,
  blockId,
  depth,
  sportColor,
}: {
  node: V6ExerciseNode;
  blockId: string;
  depth: number;
  sportColor: string;
}) {
  const hijos = node.children ?? [];
  const variantes = hijos.filter(isVariant);
  const bloques = hijos.filter((c) => !isVariant(c));
  const repite = Boolean(node.multiplier);

  const updateNodeField = useSessionEditorStore((s) => s.updateNodeField);
  const setField = (patch: Partial<V6ExerciseNode>) => updateNodeField(blockId, node.id, patch);

  /**
   * Editar sigue siendo POR DATO: cada trozo de la línea se envuelve en su disparador y
   * abre el editor que ya existía para ese campo. La línea se lee como en la biblioteca
   * y se edita como antes; no se pierde ni una capacidad.
   *
   * `amount` y `note` todavía no tienen editor propio, así que se pintan planos: mejor
   * eso que un botón que abre un desplegable vacío.
   */
  const renderChip = (field: 'amount' | 'note' | 'zone' | 'rest', contenido: ReactNode) => {
    if (field === 'zone' && node.zone) {
      return (
        <EditPopover width={240} trigger={<EditableChip>{contenido}</EditableChip>}>
          <ZoneEditor current={node.zone} onChange={(v) => setField({ zone: v })} />
        </EditPopover>
      );
    }
    if (field === 'rest' && node.rest) {
      return (
        <EditPopover width={220} trigger={<EditableChip>{contenido}</EditableChip>}>
          <RestEditor current={node.rest} onChange={(v) => setField({ rest: v })} />
        </EditPopover>
      );
    }
    return contenido;
  };

  // Hoja: una línea, con sus variaciones si las tiene.
  if (bloques.length === 0) {
    return (
      <div className="flex items-stretch overflow-hidden rounded-[8px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
        <RepeatRail
          block={
            repite
              ? {
                  repeatLabel: node.multiplier?.toLowerCase(),
                  restLabel: node.rest ? `${node.rest.mode}./${node.rest.value}` : undefined,
                }
              : null
          }
          sportColor={sportColor}
          depth={depth}
        />
        <div className="min-w-0 flex-1 py-1">
          <WorkSet
            set={toWorkLine(node)}
            variants={variantes.map(toWorkLine)}
            renderChip={renderChip}
          />
        </div>
      </div>
    );
  }

  /**
   * Un nodo que SÓLO AGRUPA no abre carril ni caja.
   *
   * `m1-1-var` (el `info Variación` que cuelga las tres variantes) o cada ronda del bloque
   * de 3× no repiten nada, no descansan nada y no tienen línea propia: son andamiaje del
   * modelo, no algo que el entrenador haya escrito. Pintarlos como grupo abría un carril
   * teñido de 56 px COMPLETAMENTE VACÍO delante de sus hijos —y encima pegado al carril del
   * bloque, que sí dice algo—, así que se veían dos bandas iguales donde sólo una informa.
   *
   * Sus hijos suben al nivel del padre. Es también lo que hace el Figma 19520-16: dentro de
   * la caja grande van directamente la caja que repite y la fila suelta, sin envoltorios
   * intermedios.
   */
  const soloAgrupa = !repite && !toWorkLine(node).amount && variantes.length === 0;
  if (soloAgrupa) {
    return (
      <>
        {bloques.map((hijo) => (
          <TreeNode
            key={hijo.id}
            node={hijo}
            blockId={blockId}
            depth={depth}
            sportColor={sportColor}
          />
        ))}
      </>
    );
  }

  // Grupo: su carril envuelve a todo lo que contiene.
  return (
    <div className="flex items-stretch overflow-hidden rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
      <RepeatRail
        block={{
          repeatLabel: node.multiplier?.toLowerCase(),
          restLabel: node.rest ? `${node.rest.mode}./${node.rest.value}` : undefined,
        }}
        sportColor={sportColor}
        depth={depth}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-1.5">
        {variantes.length > 0 && (
          <div className="px-1">
            <WorkSet set={toWorkLine(node)} variants={variantes.map(toWorkLine)} />
          </div>
        )}
        {bloques.map((hijo) => (
          <TreeNode
            key={hijo.id}
            node={hijo}
            blockId={blockId}
            depth={depth + 1}
            sportColor={sportColor}
          />
        ))}
      </div>
    </div>
  );
}

export function SessionBlockTree({
  blockId,
  nodes,
  sportColor = 'var(--color-primary)',
  depthOffset = 0,
}: {
  blockId: string;
  nodes: ReadonlyArray<V6ExerciseNode>;
  /** Color del deporte de la sesión: es lo que tiñe los carriles, como en la biblioteca. */
  sportColor?: string;
  /**
   * Nivel de partida. Cuando el BLOQUE ya pinta su propio carril alrededor del árbol, sus
   * hijos no son nivel 0: si arrancaran ahí, cada fila abriría un segundo carril de 56 px
   * con el mismo tinte que el del bloque y se verían dos bandas iguales pegadas.
   */
  depthOffset?: number;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {nodes.map((node) => (
        <TreeNode
          key={node.id}
          node={node}
          blockId={blockId}
          depth={depthOffset}
          sportColor={sportColor}
        />
      ))}
    </div>
  );
}

export { resolveZone as __resolveZoneForBlockTree };
