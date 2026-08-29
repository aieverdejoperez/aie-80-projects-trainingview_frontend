'use client';

// Editor de "Variaciones por repetición" — rangos con zona/descanso propios dentro de una
// serie que repite (ej: 12×100m → 1º-4º Z1 d./10'' · 5º-10º Z2 d./20'' · 11º-12º Z3 d./30'').
//
// Modelo (ya existente, solo le faltaba UI de creación): cada rango es un `V6ExerciseNode`
// `kind:'exercise'` con `text` (el rango: "1º-4º") + `zone`? + `rest`?, colgado de un
// envoltorio `kind:'info', prefix:'Variación'` que agrupa TODOS los rangos del nodo que
// repite. Cualquier hijo `kind:'info'` se clasifica como variación, nunca como estructura
// — ver `isVariantNode`/`splitVariantChildren` en `session-structure-summary.tsx`.

import type { V6ExerciseNode } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { RestEditor, ZoneEditor } from './session-node-field-editors';

const FIELD_LABEL_CLASS =
  'px-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]';

/**
 * Contenido del popover al hacer click en un rango ya creado (p. ej. "1º-4º"): editar su
 * texto/zona/descanso, o eliminarlo entero. Mismo patrón que cualquier chip editable de la
 * app (`EditableChip` + `EditPopover`) — este solo aporta el CONTENIDO del popover.
 */
export function VariantRangeEditor({
  current,
  onChange,
  onRemove,
}: {
  current: Pick<V6ExerciseNode, 'text' | 'zone' | 'rest'>;
  onChange: (patch: Partial<V6ExerciseNode>) => void;
  onRemove: () => void;
}) {
  const [text, setText] = useState(current.text ?? '');
  const commitText = () => onChange({ text: text.trim() || undefined });

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2">
        <p className={FIELD_LABEL_CLASS}>Rango de repeticiones</p>
        <input
          type="text"
          value={text}
          aria-label="Rango de repeticiones"
          onChange={(e) => setText(e.target.value)}
          onBlur={commitText}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              commitText();
            }
          }}
          placeholder="1º-4º"
          className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-center text-sm font-semibold text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-text-strong)]"
        />
      </div>
      <ZoneEditor current={current.zone ?? ''} onChange={(zone) => onChange({ zone })} />
      <RestEditor
        current={current.rest ?? { mode: 'd', value: '' }}
        onChange={(rest) => onChange({ rest })}
      />
      <button
        type="button"
        onClick={onRemove}
        className="flex items-center justify-center gap-1.5 rounded-md border border-[color:var(--color-danger)]/30 px-2 py-1.5 text-xs font-bold text-[color:var(--color-danger)] outline-none transition-colors hover:bg-[color:var(--color-danger)]/10"
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden />
        Eliminar este rango
      </button>
    </div>
  );
}

/**
 * Botón "+ Añadir rango" — crea un rango YA VISIBLE ("Nuevo rango", sin zona ni descanso)
 * en vez de abrir un formulario aparte: un rango en blanco de verdad (sin texto) no pasaría
 * el filtro `nodoDiceAlgo` de `session-structure-summary.tsx` y desaparecería nada más
 * crearlo. Se edita con un click, como cualquier chip de la app.
 */
export function AddVariantControl({ onAdd }: { onAdd: () => void }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      className="group/add-variant inline-flex h-8 items-center gap-2 self-start rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-1.5 pr-3 text-sm font-bold text-[color:var(--color-text-muted)] outline-none transition-[border-color,color] duration-150 hover:border-[color:var(--color-text-strong)] hover:text-[color:var(--color-text-strong)] focus-visible:border-[color:var(--color-text-strong)] focus-visible:text-[color:var(--color-text-strong)]"
    >
      <span className="flex h-5 w-5 items-center justify-center rounded-[var(--radius-sm)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-on-primary)] transition-colors duration-150 group-hover/add-variant:bg-[color:var(--color-primary)]">
        <Plus
          className="h-3.5 w-3.5 transition-transform duration-200 group-hover/add-variant:rotate-90"
          aria-hidden
        />
      </span>
      Añadir rango
    </button>
  );
}

// ─── Cobertura de repeticiones ──────────────────────────────────────
//
// Nada avisaba si los rangos creados sumaban o no el total del multiplicador: se podía
// escribir "1º-4º" y "6º-8º" sobre un `8x` y dejar el 5º sin ninguna zona/descanso propios,
// sin que nada lo dijera. El Figma que trajo Laurent ya lo pedía ("4 de 4 cubiertas").

/** "1º-4º" → 4 · "11º" → 1 · cualquier otra cosa (p. ej. "Nuevo rango" recién creado, o
 *  texto libre que no sigue el patrón) → 0: no rompe la cuenta, simplemente no cuenta. */
function tramoDe(texto: string | undefined): number {
  if (!texto) return 0;
  const rango = texto.match(/^(\d+)º\s*-\s*(\d+)º$/);
  if (rango) {
    const desde = Number.parseInt(rango[1] ?? '0', 10);
    const hasta = Number.parseInt(rango[2] ?? '0', 10);
    return hasta >= desde ? hasta - desde + 1 : 0;
  }
  return /^\d+º$/.test(texto) ? 1 : 0;
}

/** "12x" → 12 · sin match → 0 (un nodo que no repite no tiene "total" que cubrir). */
function totalDe(multiplier: string | undefined): number {
  const m = multiplier?.match(/^(\d+)x$/i);
  return m?.[1] ? Number.parseInt(m[1], 10) : 0;
}

/**
 * Cuántas repeticiones cubren los rangos ya creados, sobre el total del multiplicador.
 * `null` cuando el nodo no repite (no hay total contra el que medir) — quien llama no
 * pinta nada en ese caso, en vez de un "0 de 0" sin sentido.
 */
export function coberturaDeRangos(
  multiplier: string | undefined,
  textosDeRango: ReadonlyArray<string | undefined>,
): { cubiertas: number; total: number } | null {
  const total = totalDe(multiplier);
  if (total === 0) return null;
  const cubiertas = textosDeRango.reduce((acc, t) => acc + tramoDe(t), 0);
  return { cubiertas, total };
}

/**
 * "4 de 4 cubiertas" en gris cuando cuadra; en ámbar cuando faltan o sobran repeticiones
 * por cubrir — la señal la pide el propio Figma que trajo Laurent, aquí generalizada a
 * que funcione con cualquier reparto de rangos, no solo el que trajo de ejemplo.
 */
export function RangeCoverage({ cubiertas, total }: { cubiertas: number; total: number }) {
  const completo = cubiertas === total;
  return (
    <span
      className={cn(
        'shrink-0 text-3xs font-bold tabular-nums',
        completo ? 'text-[color:var(--color-text-faint)]' : 'text-[color:var(--color-warn-strong)]',
      )}
      title={
        completo
          ? undefined
          : cubiertas > total
            ? 'Los rangos suman más repeticiones de las que hay'
            : 'Quedan repeticiones sin zona ni descanso propios'
      }
    >
      {cubiertas} de {total} cubiertas
    </span>
  );
}
