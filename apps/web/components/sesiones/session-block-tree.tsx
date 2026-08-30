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

import type { ActivityType } from '@/lib/data/calendar-types';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { V6ExerciseNode, V6InfoPrefix } from '@/lib/data/session-editor-types';
import { computeTotalMeters, formatMeters, parseMeters } from '@/lib/data/session-volume';
import { cn } from '@/lib/utils/cn';
import {
  RepeatRail,
  type WorkLineVM,
  WorkSep,
  WorkSet,
  resolveSportFieldConfig,
  sportHasStepEditor,
} from '@/shared/session-format';
import { getZoneColorInfo } from '@/shared/ui';
import * as Popover from '@radix-ui/react-popover';
import {
  Copy,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Repeat,
  Sparkles,
  StickyNote,
  Trash2,
  Waves,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { forwardRef, useState } from 'react';
import { SessionNodeCreateForm } from './session-node-create-form';
// Editores de campo (Zona, Volumen, Descanso, Ritmo…): extraídos a un fichero propio
// para que los reutilice también el formulario de creación de pasos
// (`session-node-create-form.tsx`). `resolveZone` viaja con `ZoneEditor` porque es
// exclusivamente suyo aquí (el resto del árbol pinta zona con `getZoneColorInfo` directo).
import {
  AmountEditor,
  EditPopover,
  NumberEditor,
  PaceEditor,
  RestEditor,
  TechniqueEditor,
  ZoneEditor,
  resolveZone,
} from './session-node-field-editors';
// Variaciones por repetición (1º-4º Z1 d./10''…): crear/editar/eliminar rangos dentro de
// una serie que repite. Fichero propio porque es un editor compuesto (texto+zona+descanso
// con su propio botón "Añadir"), no un campo suelto como los de arriba.
import {
  AddVariantControl,
  RangeCoverage,
  VariantRangeEditor,
  coberturaDeRangos,
} from './session-node-variant-editor';
// ¿Qué hijo es una VARIACIÓN por repetición y cuál es estructura? La regla vive en
// `session-structure-summary` y se importa: con una copia local, el mismo nodo salía como
// fila propia con el bloque abierto y como variante con el bloque minimizado.
import { splitVariantChildren } from './session-structure-summary';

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
// (EditPopover, ZoneEditor, NumberEditor, RestEditor, PaceEditor viven en
// `session-node-field-editors.tsx` — importados arriba.)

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
      // La tinta sale de `info.ink`, no fijada a mano: sobre Z5 (morado) el onyx da 2,89:1
      // y no se lee. Ver `zone-badge.tsx`, que ya lo sabía y nadie le hacía caso.
      className="flex h-4 shrink-0 items-center rounded-[var(--radius-sm)] px-2 text-[11px] font-black leading-none"
      style={{ backgroundColor: info.token, color: info.ink }}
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
        // MEDIDO, y era grave: el aro de hover iba en `--color-primary-soft`, que sobre blanco
        // da 1,05:1, y el de foco en `--color-primary`, 1,18:1. O sea que la única pista de
        // que un chip se puede editar Y el único indicador de foco de teclado de todo el
        // árbol eran INVISIBLES — incumpliendo 2.4.7 (foco visible) y 1.4.11 (3:1) antes de
        // tocar nada. Y encima el lima está reservado a la acción principal de la pantalla.
        //
        // Ahora: el hover se dice con fondo (no con un aro), y el foco con un trazo onyx
        // PEGADO al canto del chip (`outline-offset-0`), que es la norma de Laurent — el
        // mismo recuadro un poco más negro, nunca un segundo rectángulo alrededor.
        'inline-flex items-center rounded-[var(--radius-sm)] -mx-1 px-1 cursor-pointer outline-none',
        'transition-[background-color,outline-color] duration-100',
        'hover:bg-[color:var(--color-surface-muted)]',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-[color:var(--color-text-strong)]',
        'data-[state=open]:outline data-[state=open]:outline-2 data-[state=open]:outline-offset-0 data-[state=open]:outline-[color:var(--color-text-strong)]',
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
  sportId,
  hideRepeat = false,
}: {
  blockId: string;
  node: V6ExerciseNode;
  /** Deporte de la sesión: resuelve el catálogo de Estilo/Material del editor de técnica. */
  sportId: ActivityType;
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
          <EditPopover
            width={240}
            trigger={
              <EditableChip>
                <span className="flex min-w-0 items-center gap-1.5">
                  {styleParts?.strokes.map((stroke) => (
                    <StyleChip key={stroke} name={stroke} />
                  ))}
                  {node.exerciseType && <TypeBadge value={node.exerciseType} />}
                  {allMaterial.map((material) => (
                    <MaterialChip key={material} name={material} />
                  ))}
                </span>
              </EditableChip>
            }
          >
            <TechniqueEditor
              sportId={sportId}
              style={node.style}
              material={node.material}
              exerciseType={node.exerciseType}
              onChange={(patch) => setField(patch)}
            />
          </EditPopover>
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
            <ZoneEditor
              current={node.zone}
              onChange={(v, pace) => setField(pace && !node.pace ? { zone: v, pace } : { zone: v })}
            />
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
            <PaceEditor
              current={node.pace}
              onChange={(v, zone) => setField(zone && !node.zone ? { pace: v, zone } : { pace: v })}
            />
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
  sportId,
  withOwnLine = true,
}: {
  blockId: string;
  node: V6ExerciseNode;
  /** Deporte de la sesión: resuelve el catálogo de Estilo/Material del editor de técnica. */
  sportId: ActivityType;
  /** `false` cuando la línea del nodo ya la pinta quien llama (la cabecera del bloque). */
  withOwnLine?: boolean;
}) {
  const updateNodeField = useSessionEditorStore((s) => s.updateNodeField);
  const removeNode = useSessionEditorStore((s) => s.removeNode);
  const addNode = useSessionEditorStore((s) => s.addNode);
  const { variants } = splitVariantChildren(node);

  /**
   * Editar sigue siendo POR DATO: cada trozo de la línea se envuelve en su disparador y
   * abre el editor que ya existía para ese campo. La línea se lee como en la biblioteca
   * y se edita como antes; no se pierde ni una capacidad.
   *
   * `amount` (multiplicador+volumen, aquí SIEMPRE juntos en un solo chip — a diferencia
   * de la cabecera del bloque, que los separa) y `note` (estilo+tipo+material, la
   * "técnica") tienen editor COMPUESTO: partirlos en un popover por palabra sería más
   * fricción que la propia frase que edita.
   */
  const chipDe =
    (target: V6ExerciseNode) =>
    (field: 'amount' | 'note' | 'zone' | 'rest' | 'pace', contenido: ReactNode) => {
      const setField = (patch: Partial<V6ExerciseNode>) =>
        updateNodeField(blockId, target.id, patch);
      if (field === 'amount' && (target.multiplier || target.volume !== undefined)) {
        return (
          <EditPopover width={240} trigger={<EditableChip>{contenido}</EditableChip>}>
            <AmountEditor
              multiplier={target.multiplier}
              volume={target.volume}
              onChangeMultiplier={
                target.multiplier ? (v) => setField({ multiplier: v }) : undefined
              }
              onChangeVolume={
                target.volume !== undefined ? (v) => setField({ volume: v }) : undefined
              }
            />
          </EditPopover>
        );
      }
      if (field === 'note') {
        return (
          <EditPopover width={240} trigger={<EditableChip>{contenido}</EditableChip>}>
            <TechniqueEditor
              sportId={sportId}
              style={target.style}
              material={target.material}
              exerciseType={target.exerciseType}
              onChange={(patch) => setField(patch)}
            />
          </EditPopover>
        );
      }
      if (field === 'zone' && target.zone) {
        return (
          <EditPopover width={240} trigger={<EditableChip>{contenido}</EditableChip>}>
            <ZoneEditor
              current={target.zone}
              onChange={(v, pace) =>
                setField(pace && !target.pace ? { zone: v, pace } : { zone: v })
              }
            />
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
      if (field === 'pace' && target.pace) {
        const catalog = resolveSportFieldConfig(sportId);
        return (
          <EditPopover width={220} trigger={<EditableChip>{contenido}</EditableChip>}>
            <PaceEditor
              label={catalog.paceLabel || 'Ritmo objetivo'}
              hint={catalog.paceHint || undefined}
              current={target.pace}
              onChange={(v, zone) =>
                setField(zone && !target.zone ? { pace: v, zone } : { pace: v })
              }
            />
          </EditPopover>
        );
      }
      return contenido;
    };

  // La clave de ruta identifica a la variante que se está pintando: el `id` de la línea es
  // lo único que `renderVariantChip` recibe de vuelta, así que tiene que llevar a su nodo.
  const porClave = new Map(variants.map((v) => [v.key, v.node]));

  /**
   * "+ Añadir rango" — Variaciones por repetición (1º-4º Z1 d./10'', 5º-10º Z2 d./20''…).
   * El modelo ya las soporta (`kind:'info', prefix:'Variación'` agrupando rangos
   * `kind:'exercise'` con `text`+`zone`+`rest`); lo que faltaba era poder CREARLAS. El
   * envoltorio se crea la primera vez, junto con su primer rango, en una sola llamada
   * (`addNode` recalcula id/level de todo el subárbol); las siguientes cuelgan del mismo
   * envoltorio ya existente.
   */
  const addVariantRange = () => {
    const wrapper = node.children?.find((c) => c.kind === 'info' && c.prefix === 'Variación');
    const rango = { kind: 'exercise' as const, text: 'Nuevo rango' };
    if (wrapper) {
      addNode(blockId, wrapper.id, rango);
    } else {
      addNode(blockId, node.id, {
        kind: 'info',
        prefix: 'Variación',
        children: [{ ...rango, id: 'ph', level: 1 }],
      });
    }
  };

  // Un RANGO de verdad (texto tipo "1º-4º", sin volumen propio — lo que crea
  // "+ Añadir rango") frente a, en un `3x` cuyas repeticiones tienen cada una su propio
  // ritmo, una SERIE completa con volumen/estilo/pace envuelta en el mismo envoltorio
  // `info/Variación` para que el total no se multiplique otra vez (`m2-b1-1` en los
  // fixtures). Solo el primero es "un rango": el segundo es una serie normal.
  const esRango = (target: V6ExerciseNode) => target.text !== undefined && !target.volume;

  // Cuántas repeticiones cubren los rangos ya creados — `null` si no hay ninguno todavía
  // (nada que decir) o el nodo no repite.
  const rangosTexto = variants.filter((v) => esRango(v.node)).map((v) => v.node.text);
  const cobertura = rangosTexto.length > 0 ? coberturaDeRangos(node.multiplier, rangosTexto) : null;

  return (
    <div className="flex flex-col items-start gap-1">
      <WorkSet
        set={withOwnLine ? toWorkLine(node) : { id: `${node.id}-variaciones`, amount: '' }}
        variants={variants.map((v) => ({ ...toWorkLine(v.node), id: v.key }))}
        renderChip={withOwnLine ? chipDe(node) : undefined}
        renderVariantChip={(linea, field, contenido) => {
          const target = porClave.get(linea.id);
          if (!target) return contenido;
          if (field === 'amount' && esRango(target)) {
            return (
              <EditPopover width={240} trigger={<EditableChip>{contenido}</EditableChip>}>
                <VariantRangeEditor
                  current={target}
                  onChange={(patch) => updateNodeField(blockId, target.id, patch)}
                  onRemove={() => removeNode(blockId, target.id)}
                />
              </EditPopover>
            );
          }
          return chipDe(target)(field, contenido);
        }}
      />
      {/* Solo tiene sentido partir en rangos una serie que REPITE. */}
      {Boolean(node.multiplier) && (
        <div className="flex w-full items-center justify-between gap-2">
          <AddVariantControl onAdd={addVariantRange} />
          {cobertura && <RangeCoverage {...cobertura} />}
        </div>
      )}
    </div>
  );
}

/**
 * Trigger + formulario inline para añadir un paso (serie o ronda) en este nivel del
 * árbol — raíz del bloque (`parentNodeId: null`) o dentro de una ronda concreta
 * (`parentNodeId: node.id`). Mismo lenguaje visual que el composer "Añadir bloque"
 * (`session-structure-panel.tsx`): borde punteado, sin fondo, nada de lima por defecto.
 *
 * Los deportes de apoyo (physio/nutrición/psicología/recuperación/descanso) no
 * prescriben series — `sportHasStepEditor` los filtra y aquí no se pinta nada.
 */
export function AddStepControl({
  blockId,
  parentNodeId,
  sportId,
  emptyBlock = false,
  defaultOpen = false,
}: {
  blockId: string;
  parentNodeId: string | null;
  sportId: ActivityType;
  /**
   * El bloque entero está vacío (recién creado desde el composer "Añadir bloque", sin
   * una sola serie dentro): la única cosa que hay que hacer aquí es empezar a escribirlo,
   * así que el control gana presencia — ancho completo, más aire y una frase que dice qué
   * se puede meter. En cualquier otro sitio (dentro de una Ronda, al pie de un árbol ya
   * poblado) sigue siendo el botón compacto de siempre entre filas ya escritas.
   */
  emptyBlock?: boolean;
  /**
   * Arranca ya abierto. Lo pone la tarjeta de un bloque RECIÉN creado desde el composer
   * (`autoStartStep`), para que «Añadir bloque» sea un solo gesto: el bloque nace y su
   * primer paso está listo para escribirse, sin un segundo clic sobre una caja vacía.
   */
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  if (!sportHasStepEditor(sportId)) return null;

  if (open) {
    return (
      <SessionNodeCreateForm
        blockId={blockId}
        parentNodeId={parentNodeId}
        sportId={sportId}
        onDone={() => setOpen(false)}
      />
    );
  }

  if (emptyBlock) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="group/add-step flex w-full flex-col items-center justify-center gap-1 rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] px-4 py-6 text-center outline-none transition-[border-color,background-color] duration-150 hover:border-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)] focus-visible:border-[color:var(--color-text-strong)]"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)] transition-colors duration-150 group-hover/add-step:bg-[color:var(--color-text-strong)] group-hover/add-step:text-[color:var(--color-surface)]">
          <Plus
            className="h-4 w-4 transition-transform duration-200 group-hover/add-step:rotate-90"
            aria-hidden
          />
        </span>
        <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
          Añadir el primer paso
        </span>
        <span className="text-2xs text-[color:var(--color-text-muted)]">
          Una serie suelta, o un grupo que se repite (Ronda)
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      // Laurent: «esto hazlo un poco mas grande o mejor». Era text-2xs (10,5 px) con borde
      // punteado — una accion que se repite en cada paso de cada bloque, escrita en el
      // tamano de la letra pequena. Ahora: 13 px, alto de 32 px, borde SOLIDO y el mas en
      // su cuadro lima-suave, el mismo lenguaje que «Anadir bloque» del pie del panel.
      // El punteado se va: no separaba nada y metia ruido.
      className="group/add-step inline-flex h-8 items-center gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-1.5 pr-3 text-sm font-bold text-[color:var(--color-text-muted)] outline-none transition-[border-color,color,background-color] duration-150 hover:border-[color:var(--color-text-strong)] hover:text-[color:var(--color-text-strong)] focus-visible:border-[color:var(--color-text-strong)] focus-visible:text-[color:var(--color-text-strong)]"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-[var(--radius-sm)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-on-primary)] transition-colors duration-150 group-hover/add-step:bg-[color:var(--color-primary)]">
        <Plus
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover/add-step:rotate-90"
          aria-hidden
        />
      </span>
      Añadir paso
    </button>
  );
}

/**
 * Menú de fila de un nodo (paso) — duplicar / mover / eliminar. Mismo patrón que el
 * menú del bloque completo (`session-block-card.tsx`), a nivel de nodo: son las 4
 * acciones que faltaban en el store (`removeNode`/`moveNode`/`duplicateNode`) puestas
 * en pantalla.
 */
function NodeRowMenu({
  blockId,
  nodeId,
  onEdit,
}: {
  blockId: string;
  nodeId: string;
  /** Reabre el paso ENTERO en su formulario. Sin esto sólo se podía retocar dato a dato. */
  onEdit?: () => void;
}) {
  const duplicateNode = useSessionEditorStore((s) => s.duplicateNode);
  const moveNode = useSessionEditorStore((s) => s.moveNode);
  const removeNode = useSessionEditorStore((s) => s.removeNode);

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label="Acciones del paso"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] outline-none transition-colors duration-150 hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:bg-[color:var(--color-primary-soft)] data-[state=open]:bg-[color:var(--color-primary-soft)] data-[state=open]:text-[color:var(--color-text-strong)]"
      >
        <MoreHorizontal className="h-3.5 w-3.5" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={4}
          className="z-50 min-w-[160px] overflow-hidden rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
        >
          {onEdit && (
            <>
              <button
                type="button"
                onClick={onEdit}
                className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs font-semibold text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden />
                Editar el paso
              </button>
              <div className="my-1 h-px bg-[color:var(--color-border)]" />
            </>
          )}
          <button
            type="button"
            onClick={() => duplicateNode(blockId, nodeId)}
            className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden />
            Duplicar
          </button>
          <button
            type="button"
            onClick={() => moveNode(blockId, nodeId, -1)}
            className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
          >
            ↑ Mover arriba
          </button>
          <button
            type="button"
            onClick={() => moveNode(blockId, nodeId, 1)}
            className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-text)] hover:bg-[color:var(--color-surface-muted)]"
          >
            ↓ Mover abajo
          </button>
          <div className="my-1 h-px bg-[color:var(--color-border)]" />
          <button
            type="button"
            onClick={() => removeNode(blockId, nodeId)}
            className="flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-xs text-[color:var(--color-danger)] hover:bg-[color:var(--color-danger)]/10"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden />
            Eliminar
          </button>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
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
  sportId,
}: {
  node: V6ExerciseNode;
  blockId: string;
  depth: number;
  sportColor: string;
  sportId: ActivityType;
}) {
  const [editando, setEditando] = useState(false);
  // El reparto entre VARIACIONES y estructura sale de `splitVariantChildren`: una regla,
  // una función pura, compartida con el resumen minimizado y con la tarjeta del bloque.
  const { variants: variantes, blocks: bloques } = splitVariantChildren(node);
  const repite = Boolean(node.multiplier);

  /**
   * Hoja de verdad vs. "Ronda" recién creada y todavía vacía.
   *
   * `children: []` (array VACÍO pero presente) es la marca que pone
   * `SessionNodeCreateForm` al elegir "Grupo que se repite (Ronda)": un contenedor
   * intencional, aunque todavía no tenga series dentro. Un nodo sin ese campo
   * (`children: undefined`) es una hoja de verdad — la condición original
   * (`bloques.length === 0`) no distinguía los dos casos, así que una Ronda recién
   * creada se pintaba como hoja y desaparecía en cuanto `soloAgrupa` la aplanaba
   * (`bloques.map` sobre un array vacío no pinta nada).
   */
  const esHoja = node.children === undefined && bloques.length === 0;
  if (esHoja) {
    // Reabrir el paso ENTERO sustituye su fila por el formulario, en el mismo sitio: nada de
    // modal. La fila que se está editando no puede seguir pintada debajo — se veria el paso
    // dos veces, con dos valores distintos mientras se escribe.
    if (editando) {
      return (
        <SessionNodeCreateForm
          blockId={blockId}
          parentNodeId={null}
          sportId={sportId}
          nodeToEdit={node}
          onDone={() => setEditando(false)}
        />
      );
    }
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
        <div className="flex min-w-0 flex-1 items-center">
          <div className="min-w-0 flex-1 py-1">
            <NodeWorkSet blockId={blockId} node={node} sportId={sportId} />
          </div>
          <NodeRowMenu blockId={blockId} nodeId={node.id} onEdit={() => setEditando(true)} />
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
   *
   * `bloques.length > 0` es lo que impide que esto atrape a una Ronda recién creada y
   * TODAVÍA vacía: sin esa condición, `bloques.map` sobre un array vacío no pintaba nada
   * y el grupo desaparecía en cuanto se guardaba sin contenido dentro.
   */
  const soloAgrupa =
    bloques.length > 0 && !repite && !toWorkLine(node).amount && variantes.length === 0;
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
            sportId={sportId}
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
        <div className="flex items-center justify-end">
          <NodeRowMenu blockId={blockId} nodeId={node.id} onEdit={() => setEditando(true)} />
        </div>
        {/* Un grupo también se reabre entero. Aquí el formulario va DENTRO del carril, no en
            lugar de él: lo que se reescribe es la cabecera del grupo, y las series que tiene
            dentro se quedan donde están (`handleSave` las conserva). */}
        {editando && (
          <SessionNodeCreateForm
            blockId={blockId}
            parentNodeId={null}
            sportId={sportId}
            nodeToEdit={node}
            onDone={() => setEditando(false)}
          />
        )}
        {/*
          `|| repite` es el arreglo del huevo-y-la-gallina DENTRO de un subbloque, que
          Laurent cazó mirando la pantalla: «me parece que falta poder añadir la opción de
          rango dentro de otro subbloque».

          Con sólo `variantes.length > 0`, una Ronda que repite (`3x`) pero todavía SIN
          rangos no pintaba `NodeWorkSet`, y `AddVariantControl` vive dentro de él: el
          control que crea el primer rango sólo aparecía cuando ya había uno, así que el
          primero no se podía crear nunca.

          Es exactamente el mismo fallo que `session-block-card.tsx` ya había arreglado
          para el nodo CABECERA (ahí se llama `puedeAnadirRango`, con su comentario). El
          arreglo no llegó a los nodos anidados del árbol: misma clase, otro sitio.
        */}
        {(variantes.length > 0 || repite) && (
          <div className="px-1">
            <NodeWorkSet blockId={blockId} node={node} sportId={sportId} />
          </div>
        )}
        {bloques.map((hijo) => (
          <TreeNode
            key={hijo.id}
            node={hijo}
            blockId={blockId}
            depth={depth + 1}
            sportColor={sportColor}
            sportId={sportId}
          />
        ))}
        <AddStepControl blockId={blockId} parentNodeId={node.id} sportId={sportId} />
      </div>
    </div>
  );
}

export function SessionBlockTree({
  blockId,
  nodes,
  sportColor = 'var(--color-primary)',
  sportId,
  depthOffset = 0,
}: {
  blockId: string;
  nodes: ReadonlyArray<V6ExerciseNode>;
  /** Color del deporte de la sesión: es lo que tiñe los carriles, como en la biblioteca. */
  sportColor?: string;
  /** Deporte de la sesión: resuelve el catálogo de campos de "Añadir paso". */
  sportId: ActivityType;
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
          sportId={sportId}
        />
      ))}
      {/*
        Siempre a la raíz del bloque (`parentNodeId: null`), incluso cuando esta lista
        pinta nodos IZADOS de un hijo único (`resolveBlockRail` con `hoisted: true`): en
        ese caso minoritario "Añadir paso" mete el nuevo nodo como hermano de nivel
        superior en vez de dentro del grupo izado — nunca incorrecto, solo menos fino.
        Simplificación deliberada; anidar dentro del grupo izado desde aquí exigiría que
        `resolveBlockRail` expusiera el id del nodo izado, que hoy no expone.
      */}
      <AddStepControl blockId={blockId} parentNodeId={null} sportId={sportId} />
    </div>
  );
}

export { resolveZone as __resolveZoneForBlockTree };
