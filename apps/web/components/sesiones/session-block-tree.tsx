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
import type { V6ExerciseNode, V6InfoPrefix, V6RestMode } from '@/lib/data/session-editor-types';
import { computeTotalMeters, formatMeters, parseMeters } from '@/lib/data/session-volume';
import { cn } from '@/lib/utils/cn';
import { RepeatRail, type WorkLineVM, WorkSep, WorkSet } from '@/shared/session-format';
import { getZoneColorInfo } from '@/shared/ui';
import * as Popover from '@radix-ui/react-popover';
import { Layers, Repeat, Sparkles, StickyNote, Waves } from 'lucide-react';
import type { ReactNode } from 'react';
import { forwardRef, useState } from 'react';
// ¿Qué hijo es una VARIACIÓN por repetición y cuál es estructura? La regla vive en
// `session-structure-summary` y se importa: con una copia local, el mismo nodo salía como
// fila propia con el bloque abierto y como variante con el bloque minimizado.
import { splitVariantChildren } from './session-structure-summary';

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

/**
 * Editor numérico de Volumen y Repeticiones.
 *
 * SIN botones -/+, que es regla del proyecto y no un capricho: para pasar de 4×100 a
 * 12×100 hacían falta ocho clics, y con `step = 25` en metros llegar a 800 desde 100 eran
 * veintiocho. Se escribe la cifra y ya está — que es lo que hace cualquiera que sepa
 * cuánto quiere nadar.
 *
 * El valor se confirma al SALIR del campo o con Intro, no en cada tecla: tecleando "12" un
 * `onChange` por pulsación grabaría primero un "1" y el árbol entero parpadearía a 1×100.
 */
function NumberEditor({
  label,
  current,
  unit,
  min = 1,
  max = 9999,
  onChange,
}: {
  label: string;
  current: string;
  unit: string;
  /** Aceptado y no usado: lo pasan las llamadas de volumen. Sin steppers no hay paso. */
  step?: number;
  min?: number;
  max?: number;
  onChange: (value: string) => void;
}) {
  const numericMatch = current.match(/^(\d+(?:\.\d+)?)/);
  const initial = numericMatch ? numericMatch[1] : String(min);
  const [value, setValue] = useState<string>(initial ?? String(min));

  const commit = () => {
    const parsed = Number.parseFloat(value);
    if (Number.isNaN(parsed)) {
      setValue(initial ?? String(min));
      return;
    }
    const clamped = Math.max(min, Math.min(max, parsed));
    setValue(String(clamped));
    onChange(`${clamped}${unit}`);
  };

  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
        {label}
      </p>
      <div className="flex items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] focus-within:border-[color:var(--color-primary)] focus-within:ring-2 focus-within:ring-[color:var(--color-primary-soft)]">
        <input
          type="text"
          inputMode="decimal"
          value={value}
          aria-label={label}
          onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ''))}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commit();
            }
          }}
          className="w-full bg-transparent px-2 py-1.5 text-right text-base font-bold tabular-nums text-[color:var(--color-text-strong)] outline-none"
        />
        <span className="px-2 text-xs font-medium text-[color:var(--color-text-muted)]">
          {unit}
        </span>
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
              <NumberEditor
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
              <NumberEditor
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

/**
 * Una serie con SUS variaciones, en la caja hundida de `WorkSet`, y cada dato editable donde
 * está: la línea edita el nodo, y cada variación edita el suyo.
 *
 * Vive suelto y EXPORTADO porque lo necesitan dos sitios: el árbol desplegado y la tarjeta
 * del bloque, cuyo nodo raíz se promueve a la cabecera. La tarjeta bajaba las variaciones de
 * ese raíz al cuerpo como nodos de primer nivel y ahí ya no eran variaciones de nada: cada
 * una abría su propia tarjeta con su marco y su carril vacío —cuatro marcos para un solo
 * bloque— y el `12×100m` del que dependen no aparecía por ningún lado.
 */
export function NodeWorkSet({
  blockId,
  node,
  withOwnLine = true,
}: {
  blockId: string;
  node: V6ExerciseNode;
  /** `false` cuando la línea del nodo ya la pinta quien llama (la cabecera del bloque). */
  withOwnLine?: boolean;
}) {
  const updateNodeField = useSessionEditorStore((s) => s.updateNodeField);
  const { variants } = splitVariantChildren(node);

  /**
   * Editar sigue siendo POR DATO: cada trozo de la línea se envuelve en su disparador y
   * abre el editor que ya existía para ese campo. La línea se lee como en la biblioteca
   * y se edita como antes; no se pierde ni una capacidad.
   *
   * `amount` y `note` todavía no tienen editor propio, así que se pintan planos: mejor
   * eso que un botón que abre un desplegable vacío.
   */
  const chipDe =
    (target: V6ExerciseNode) =>
    (field: 'amount' | 'note' | 'zone' | 'rest', contenido: ReactNode) => {
      const setField = (patch: Partial<V6ExerciseNode>) =>
        updateNodeField(blockId, target.id, patch);
      if (field === 'zone' && target.zone) {
        return (
          <EditPopover width={240} trigger={<EditableChip>{contenido}</EditableChip>}>
            <ZoneEditor current={target.zone} onChange={(v) => setField({ zone: v })} />
          </EditPopover>
        );
      }
      if (field === 'rest' && target.rest) {
        return (
          <EditPopover width={220} trigger={<EditableChip>{contenido}</EditableChip>}>
            <RestEditor current={target.rest} onChange={(v) => setField({ rest: v })} />
          </EditPopover>
        );
      }
      return contenido;
    };

  // La clave de ruta identifica a la variante que se está pintando: el `id` de la línea es
  // lo único que `renderVariantChip` recibe de vuelta, así que tiene que llevar a su nodo.
  const porClave = new Map(variants.map((v) => [v.key, v.node]));

  return (
    <WorkSet
      set={withOwnLine ? toWorkLine(node) : { id: `${node.id}-variaciones`, amount: '' }}
      variants={variants.map((v) => ({ ...toWorkLine(v.node), id: v.key }))}
      renderChip={withOwnLine ? chipDe(node) : undefined}
      renderVariantChip={(linea, field, contenido) => {
        const target = porClave.get(linea.id);
        return target ? chipDe(target)(field, contenido) : contenido;
      }}
    />
  );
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
  // El reparto entre VARIACIONES y estructura sale de `splitVariantChildren`: una regla,
  // una función pura, compartida con el resumen minimizado y con la tarjeta del bloque.
  const { variants: variantes, blocks: bloques } = splitVariantChildren(node);
  const repite = Boolean(node.multiplier);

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
          <NodeWorkSet blockId={blockId} node={node} />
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
            <NodeWorkSet blockId={blockId} node={node} />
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
