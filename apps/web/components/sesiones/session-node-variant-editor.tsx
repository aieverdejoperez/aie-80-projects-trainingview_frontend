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
      className="group/add-variant flex items-center gap-1 self-start rounded-md px-1.5 py-1 text-3xs font-bold text-[color:var(--color-text-muted)] outline-none transition-colors hover:text-[color:var(--color-text-strong)]"
    >
      <Plus
        className="h-3 w-3 transition-transform duration-200 group-hover/add-variant:rotate-90"
        aria-hidden
      />
      Añadir rango
    </button>
  );
}
