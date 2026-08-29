'use client';

// CMP-R012.C001-EDITOR-NodeCreateForm — fila inline "Añadir paso" dentro de un bloque.
//
// Es la pieza que faltaba: `addBlock` (el composer "Añadir bloque") crea un bloque
// VACÍO y, hasta ahora, no había ninguna forma humana de meterle contenido — solo el
// chat SIKU podía poblar `nodes`. Este formulario construye UN `V6ExerciseNode` (una
// Serie suelta, o una Ronda que agrupa series futuras) y lo añade con `addNode`.
//
// Una vez guardado, el nodo se pinta con el árbol normal (`TreeNode`/`NodeWorkSet`) y
// es editable campo a campo con los popovers que YA existen (`EditableChip` +
// `EditPopover` en `session-block-tree.tsx`): este formulario solo pone los valores
// iniciales, no sustituye la edición posterior.

import type { ActivityType } from '@/lib/data/calendar-types';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import type { V6ExerciseNode, V6ExerciseType, V6RestMode } from '@/lib/data/session-editor-types';
import { cn } from '@/lib/utils/cn';
import { type VolumeUnit, resolveSportFieldConfig } from '@/shared/session-format';
import { Check, X } from 'lucide-react';
import { useState } from 'react';
import {
  GearEditor,
  IntentEditor,
  NoteEditor,
  NumberEditor,
  PaceEditor,
  RestEditor,
  StyleEditor,
  ZoneEditor,
} from './session-node-field-editors';

type NodeShape = 'series' | 'round';

const FIELD_LABEL_CLASS =
  'px-1 text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]';

/** `"4"` + unidad → `"4m"`/`"4km"`/`"4'"`/`"4''"`/`"4reps"`, o `undefined` si está vacío. */
function withUnit(raw: string, unit: VolumeUnit): string | undefined {
  const n = raw.trim();
  return n ? `${n}${unit}` : undefined;
}

export function SessionNodeCreateForm({
  blockId,
  parentNodeId,
  sportId,
  onDone,
}: {
  blockId: string;
  parentNodeId: string | null;
  sportId: ActivityType;
  onDone: () => void;
}) {
  const addNode = useSessionEditorStore((s) => s.addNode);
  const catalog = resolveSportFieldConfig(sportId);

  const [shape, setShape] = useState<NodeShape>('series');
  const [multiplier, setMultiplier] = useState<string | undefined>(undefined);
  const [restOn, setRestOn] = useState(false);
  const [rest, setRest] = useState<{ mode: V6RestMode; value: string }>({
    mode: 'd',
    value: '',
  });
  const [zone, setZone] = useState<string | undefined>(undefined);
  const [volumeUnit, setVolumeUnit] = useState<VolumeUnit>(catalog.volumeUnits[0]);
  const [volumeRaw, setVolumeRaw] = useState('');
  const [detail, setDetail] = useState('');
  const [gear, setGear] = useState<string[]>([]);
  const [pace, setPace] = useState('');
  const [intent, setIntent] = useState<V6ExerciseType | undefined>(undefined);
  const [note, setNote] = useState('');

  const handleSave = () => {
    const children: V6ExerciseNode[] | undefined = note.trim()
      ? [
          {
            // id/level de relleno: `addNode` recalcula TODO el subárbol (ver
            // `session-editor-store.ts`), así que lo que se ponga aquí es irrelevante.
            id: 'note',
            level: 1,
            kind: 'info',
            prefix: 'Nota',
            text: note.trim(),
          },
        ]
      : undefined;

    const base = {
      kind: 'exercise' as const,
      multiplier,
      zone,
      rest: restOn && rest.value.trim() ? rest : undefined,
    };

    if (shape === 'round') {
      addNode(blockId, parentNodeId, {
        ...base,
        // `children: []` (nunca `undefined`) es la marca que decide que este nodo se
        // pinta como GRUPO aunque todavía no tenga series dentro — ver `TreeNode` en
        // `session-block-tree.tsx`.
        children: children ?? [],
      });
    } else {
      addNode(blockId, parentNodeId, {
        ...base,
        volume: withUnit(volumeRaw, volumeUnit),
        style: detail.trim() || undefined,
        material: gear.length > 0 ? gear : undefined,
        pace: catalog.showPace && pace.trim() ? pace.trim() : undefined,
        exerciseType: intent,
        children,
      });
    }
    onDone();
  };

  return (
    <div className="flex flex-col gap-3 rounded-[var(--radius-md)] border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3">
      <div className="flex items-center justify-between">
        <p className="text-2xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
          Añadir paso
        </p>
        <button
          type="button"
          onClick={onDone}
          className="rounded-full px-2 py-0.5 text-2xs font-semibold text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
        >
          Cancelar
        </button>
      </div>

      {/* Tipo: Serie (una línea de trabajo) vs Ronda (grupo que repite y contiene series). */}
      <div className="flex flex-col gap-2">
        <p className={FIELD_LABEL_CLASS}>Tipo</p>
        <div className="flex gap-1.5">
          {(
            [
              {
                id: 'series' as const,
                label: 'Serie',
                hint: 'Una línea de trabajo',
              },
              {
                id: 'round' as const,
                label: 'Grupo que se repite (Ronda)',
                hint: 'Contiene series',
              },
            ] satisfies ReadonlyArray<{
              id: NodeShape;
              label: string;
              hint: string;
            }>
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              title={opt.hint}
              onClick={() => setShape(opt.id)}
              className={cn(
                'flex-1 rounded-md border px-3 py-1.5 text-left text-xs font-bold transition-colors',
                shape === opt.id
                  ? 'border-[color:var(--color-text-strong)] bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]'
                  : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-faint)]',
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Comunes a Serie y Ronda: repeticiones, zona, recuperación. */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <NumberEditor
          label="Repeticiones"
          current={multiplier ?? ''}
          unit="x"
          min={1}
          max={50}
          onChange={(v) => setMultiplier(v === '1x' ? undefined : v)}
        />
        <ZoneEditor
          current={zone ?? ''}
          onChange={(z, autoPace) => {
            setZone(z);
            if (autoPace && !pace) setPace(autoPace);
          }}
        />
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <p className={FIELD_LABEL_CLASS}>Recuperación</p>
            <button
              type="button"
              onClick={() => setRestOn((v) => !v)}
              className="text-2xs font-semibold text-[color:var(--color-text-muted)] underline-offset-2 hover:underline"
            >
              {restOn ? 'Quitar' : 'Añadir'}
            </button>
          </div>
          {restOn && <RestEditor current={rest} onChange={setRest} />}
        </div>
      </div>

      {shape === 'series' && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <p className={FIELD_LABEL_CLASS}>Volumen</p>
                {catalog.volumeUnits.length > 1 && (
                  <div className="flex gap-1 rounded-md bg-[color:var(--color-surface-muted)] p-0.5">
                    {catalog.volumeUnits.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setVolumeUnit(u)}
                        className={cn(
                          'rounded-sm px-1.5 py-0.5 font-mono text-3xs font-semibold transition-colors',
                          volumeUnit === u
                            ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-[var(--shadow-sm)]'
                            : 'text-[color:var(--color-text-muted)]',
                        )}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <NumberEditor
                label=""
                ariaLabel="Volumen"
                current={volumeRaw}
                unit={volumeUnit}
                min={0}
                max={99999}
                onChange={(v) => setVolumeRaw(v.replace(volumeUnit, ''))}
              />
            </div>
            <StyleEditor
              label={catalog.detailLabel}
              current={detail}
              options={catalog.detailOptions}
              onChange={setDetail}
            />
            {catalog.showPace && (
              <PaceEditor
                label={catalog.paceLabel}
                hint={catalog.paceHint}
                current={pace}
                onChange={(p, autoZone) => {
                  setPace(p);
                  if (autoZone && !zone) setZone(autoZone);
                }}
              />
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {catalog.gearOptions.length > 0 && (
              <GearEditor current={gear} options={catalog.gearOptions} onChange={setGear} />
            )}
            <IntentEditor current={intent} onChange={setIntent} />
          </div>
        </>
      )}

      <NoteEditor current={note} onChange={setNote} />

      <div className="flex justify-end gap-2 border-t border-[color:var(--color-border)] pt-2.5">
        <button
          type="button"
          onClick={onDone}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-bold text-[color:var(--color-text-muted)] outline-none transition-colors hover:bg-[color:var(--color-surface-muted)]"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
          Cancelar
        </button>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-1.5 rounded-[var(--radius-md)] bg-[color:var(--color-text-strong)] px-3 py-1.5 text-xs font-bold text-[color:var(--color-surface)] outline-none transition-colors hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]"
        >
          <Check className="h-3.5 w-3.5" aria-hidden />
          Guardar
        </button>
      </div>
    </div>
  );
}
