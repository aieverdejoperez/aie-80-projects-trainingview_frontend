'use client';

// edit-macrocycle-modal.tsx — modal F3 de edición de un macrociclo.
// figma-frame: 16276:9948 / 16368:10554 (con selector de color)
//
// Radix Dialog (focus-trap + Escape + portal automáticos). Mismo patrón que
// new-season-modal.tsx. Recibe el ciclo inicial como `initialData` para pre-rellenar
// el formulario; emite `onSubmit(patch)` con solo los campos modificados (PATCH parcial).
//
// Color: paleta fija de 10 colores de entrenamiento. Sin color picker libre — evita
// colores arbitrarios que no encajan con el sistema de temas.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';

import type { Macrocycle } from '../api/contracts/_shared';
import type { UpdateMacrocycleRequest } from '../api/contracts/planning-cycle-actions.contract';
import { useSeasonListQuery } from '../api/queries';
import { useSeasonStore } from '../season-store';

// Paleta de ciclos: 10 tokens CSS definidos en brand-tokens.css (--color-cycle-N).
// Se usan como dato de usuario (color del macrociclo), no como tokens de marca.
const CYCLE_COLORS = Array.from({ length: 10 }, (_, i) => `var(--color-cycle-${i + 1})`);

export interface EditMacrocycleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Macrociclo a editar (pre-rellena el formulario). */
  initialData: Macrocycle | null;
  submitting: boolean;
  submitError: boolean;
  onSubmit: (macroId: string, patch: UpdateMacrocycleRequest) => void;
}

export function EditMacrocycleModal({
  open,
  onOpenChange,
  initialData,
  submitting,
  submitError,
  onSubmit,
}: EditMacrocycleModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const d = t.detail;
  const tm = d.edit_macro;

  // Objetivos A/B/C de la temporada activa — opciones del selector `objective_id`
  // (el macro REFERENCIA un objetivo de la Temporada, no duplica evento+fecha).
  // El season-store solo guarda identidad (SeasonRef); los objetivos viven en la
  // query season/list, ya montada por el top-nav (TanStack deduplica el fetch).
  const activeSeasonId = useSeasonStore((s) => s.activeSeasonId);
  const { data: seasonList } = useSeasonListQuery();
  const seasonObjectives =
    seasonList?.seasons.find((s) => s.id === activeSeasonId)?.objectives ?? [];

  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [color, setColor] = useState<string>('');
  const [objectives, setObjectives] = useState('');
  const [objectiveId, setObjectiveId] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Sincronizar con initialData cada vez que cambia (modal reutilizado).
  useEffect(() => {
    if (open && initialData) {
      setName(initialData.name ?? '');
      setStartDate(initialData.start_date ?? '');
      setEndDate(initialData.end_date ?? '');
      setColor(initialData.color ?? '');
      setObjectives(Array.isArray(initialData.objectives) ? initialData.objectives.join('\n') : '');
      setObjectiveId(initialData.objective_id ?? '');
      setValidationError(null);
    }
  }, [open, initialData]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !initialData) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError(tm.error_name_required);
      return;
    }
    if (startDate && endDate && endDate <= startDate) {
      setValidationError(tm.error_dates_order);
      return;
    }
    setValidationError(null);

    const patch: UpdateMacrocycleRequest = {
      name: trimmedName,
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
      ...(color ? { color } : {}),
      objectives: objectives
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      ...(objectiveId ? { objective_id: objectiveId } : {}),
    };

    onSubmit(initialData.id, patch);
  };

  const errorMessage = validationError ?? (submitError ? tm.error_submit : null);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[min(520px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
          data-component-id="CMP-R013-EditMacrocycleModal"
        >
          <header className="mb-5 flex items-start justify-between gap-3">
            <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold tracking-normal text-[color:var(--color-text-strong)]">
              {tm.title}
            </Dialog.Title>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label={tm.cancel}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] border border-[color:var(--color-border-soft)] text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
              >
                <Icon name="x" size={14} />
              </button>
            </Dialog.Close>
          </header>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Nombre */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="edit-macro-name">{tm.name_label}</FieldLabel>
              <input
                id="edit-macro-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                autoFocus
                className={fieldClass}
              />
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-macro-start">{tm.start_label}</FieldLabel>
                <input
                  id="edit-macro-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-macro-end">{tm.end_label}</FieldLabel>
                <input
                  id="edit-macro-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            {/* Color */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel>{tm.color_label}</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {CYCLE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={c}
                    aria-pressed={color === c}
                    onClick={() => setColor(color === c ? '' : c)}
                    className={cn(
                      'size-7 rounded-full border-2 transition',
                      color === c
                        ? 'border-[color:var(--color-text-strong)] ring-2 ring-[color:var(--color-text-strong)] ring-offset-1'
                        : 'border-transparent hover:scale-110',
                    )}
                    style={{ backgroundColor: c }}
                  />
                ))}
                {/* Sin color (quitar selección) */}
                <button
                  type="button"
                  aria-label="Sin color"
                  aria-pressed={!color}
                  onClick={() => setColor('')}
                  className={cn(
                    'flex size-7 items-center justify-center rounded-full border-2 transition',
                    !color
                      ? 'border-[color:var(--color-text-strong)]'
                      : 'border-[color:var(--color-border)] hover:scale-110',
                  )}
                >
                  <Icon name="x" size={11} className="text-[color:var(--color-text-muted)]" />
                </button>
              </div>
              {/* Preview del color seleccionado */}
              {color ? (
                <span className="flex items-center gap-1.5 text-xs text-[color:var(--color-text-muted)]">
                  <span
                    className="inline-block size-2.5 rounded-full"
                    style={{ backgroundColor: color }}
                    aria-hidden
                  />
                  {color}
                </span>
              ) : null}
            </div>

            {/* Objetivos de entrenamiento (uno por línea, como en el mesociclo) */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="edit-macro-objectives">{tm.objectives_label}</FieldLabel>
              <textarea
                id="edit-macro-objectives"
                value={objectives}
                onChange={(e) => setObjectives(e.target.value)}
                rows={2}
                className={cn(fieldClass, 'resize-none')}
              />
            </div>

            {/* Objetivo de temporada que ancla el macro (referencia, no texto libre:
                el evento y su fecha viven en la Temporada) */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="edit-macro-objective">{tm.target_event_label}</FieldLabel>
              <select
                id="edit-macro-objective"
                value={objectiveId}
                onChange={(e) => setObjectiveId(e.target.value)}
                className={fieldClass}
              >
                <option value="">—</option>
                {seasonObjectives.map((o) => (
                  <option key={o.id} value={o.id}>
                    {`${o.priority} · ${o.name} (${o.date})`}
                  </option>
                ))}
              </select>
            </div>

            {/* Error */}
            {errorMessage ? (
              <div
                role="alert"
                className="rounded-[var(--radius-md)] border border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-3 py-2 text-sm text-[color:var(--color-danger-strong)]"
              >
                {errorMessage}
              </div>
            ) : null}

            {/* Acciones */}
            <div className="mt-1 flex items-center justify-end gap-2">
              <Dialog.Close asChild>
                <Button
                  eventId="planning.season.editor.cancel"
                  type="button"
                  variant="ghost"
                  size="md"
                  disabled={submitting}
                >
                  {tm.cancel}
                </Button>
              </Dialog.Close>
              <Button
                eventId="planning.season.edit"
                type="submit"
                variant="primary"
                size="md"
                loading={submitting}
              >
                {submitting ? tm.submitting : tm.submit}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// ─── Primitivas locales del formulario (idénticas a new-season-modal) ─────────

const fieldClass =
  'w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-sm text-[color:var(--color-text)] placeholder:text-[color:var(--color-text-faint)] focus:outline-none focus:ring-2 focus:ring-[color:var(--color-primary)] focus:ring-offset-1';

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className="text-xs font-semibold text-[color:var(--color-text-muted)]">
      {children}
    </label>
  );
}
