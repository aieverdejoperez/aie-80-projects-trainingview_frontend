'use client';

// edit-microcycle-modal.tsx — modal F3 de edición de un microciclo.
// figma-frame: 16872:12020
//
// Mismo patrón Radix Dialog. Incluye selector de foco (focus enum), Carga objetivo,
// fechas y notas libres. Emite `onSubmit(microId, patch)`.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';

import type { MicroFocus, Microcycle } from '../api/contracts/_shared';
import type { UpdateMicrocycleRequest } from '../api/contracts/planning-cycle-actions.contract';

const MICRO_FOCUSES: ReadonlyArray<MicroFocus> = [
  'volume',
  'intensity',
  'recovery',
  'capacity',
  'base',
  'taper',
];

export interface EditMicrocycleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Microciclo a editar (pre-rellena el formulario). */
  initialData: Microcycle | null;
  submitting: boolean;
  submitError: boolean;
  onSubmit: (microId: string, patch: UpdateMicrocycleRequest) => void;
}

export function EditMicrocycleModal({
  open,
  onOpenChange,
  initialData,
  submitting,
  submitError,
  onSubmit,
}: EditMicrocycleModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const d = t.detail;
  const tm = d.edit_micro;

  const [name, setName] = useState('');
  const [focus, setFocus] = useState<MicroFocus>('volume');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [targetNLoad, setTargetNLoad] = useState('');
  const [targetCLoad, setTargetCLoad] = useState('');
  const [targetMLoad, setTargetMLoad] = useState('');
  const [notes, setNotes] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialData) {
      setName(initialData.name ?? '');
      setFocus(initialData.focus ?? 'volume');
      setStartDate(initialData.start_date ?? '');
      setEndDate(initialData.end_date ?? '');
      setTargetNLoad(
        typeof initialData.target_neuromuscular_load === 'number'
          ? String(initialData.target_neuromuscular_load)
          : '',
      );
      setTargetCLoad(
        typeof initialData.target_cardiovascular_load === 'number'
          ? String(initialData.target_cardiovascular_load)
          : '',
      );
      setTargetMLoad(
        typeof initialData.target_metabolic_load === 'number'
          ? String(initialData.target_metabolic_load)
          : '',
      );
      setNotes(initialData.notes ?? '');
      setValidationError(null);
    }
  }, [open, initialData]);

  const focusLabel = (f: MicroFocus): string => {
    switch (f) {
      case 'volume':
        return d.micro_focus_volume;
      case 'intensity':
        return d.micro_focus_intensity;
      case 'recovery':
        return d.micro_focus_recovery;
      case 'capacity':
        return d.micro_focus_capacity;
      case 'base':
        return d.micro_focus_base;
      case 'taper':
        return d.micro_focus_taper;
    }
  };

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

    const nNum = targetNLoad !== '' ? Number(targetNLoad) : undefined;
    const cNum = targetCLoad !== '' ? Number(targetCLoad) : undefined;
    const mNum = targetMLoad !== '' ? Number(targetMLoad) : undefined;

    const patch: UpdateMicrocycleRequest = {
      name: trimmedName,
      focus,
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
      ...(typeof nNum === 'number' && !Number.isNaN(nNum)
        ? { target_neuromuscular_load: nNum }
        : {}),
      ...(typeof cNum === 'number' && !Number.isNaN(cNum)
        ? { target_cardiovascular_load: cNum }
        : {}),
      ...(typeof mNum === 'number' && !Number.isNaN(mNum) ? { target_metabolic_load: mNum } : {}),
      notes: notes.trim(),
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
            'fixed left-1/2 top-1/2 z-50 w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
          data-component-id="CMP-R013-EditMicrocycleModal"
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
              <FieldLabel htmlFor="edit-micro-name">{tm.name_label}</FieldLabel>
              <input
                id="edit-micro-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={fieldClass}
              />
            </div>

            {/* Foco */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="edit-micro-focus">{tm.focus_label}</FieldLabel>
              <select
                id="edit-micro-focus"
                value={focus}
                onChange={(e) => setFocus(e.target.value as MicroFocus)}
                className={fieldClass}
              >
                {MICRO_FOCUSES.map((f) => (
                  <option key={f} value={f}>
                    {focusLabel(f)}
                  </option>
                ))}
              </select>
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-micro-start">{tm.start_label}</FieldLabel>
                <input
                  id="edit-micro-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-micro-end">{tm.end_label}</FieldLabel>
                <input
                  id="edit-micro-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            {/* Tridimensional Load objetivos */}
            <div className="grid grid-cols-3 gap-3">
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-micro-nload">N. Load</FieldLabel>
                <input
                  id="edit-micro-nload"
                  type="number"
                  min={0}
                  step={1}
                  value={targetNLoad}
                  onChange={(e) => setTargetNLoad(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-micro-cload">C. Load</FieldLabel>
                <input
                  id="edit-micro-cload"
                  type="number"
                  min={0}
                  step={1}
                  value={targetCLoad}
                  onChange={(e) => setTargetCLoad(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-micro-mload">M. Load</FieldLabel>
                <input
                  id="edit-micro-mload"
                  type="number"
                  min={0}
                  step={1}
                  value={targetMLoad}
                  onChange={(e) => setTargetMLoad(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            {/* Notas */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="edit-micro-notes">{tm.notes_label}</FieldLabel>
              <textarea
                id="edit-micro-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className={cn(fieldClass, 'resize-none')}
              />
            </div>

            {errorMessage ? (
              <div
                role="alert"
                className="rounded-[var(--radius-md)] border border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-3 py-2 text-sm text-[color:var(--color-danger-strong)]"
              >
                {errorMessage}
              </div>
            ) : null}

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

const fieldClass =
  'w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-sm text-[color:var(--color-text)] placeholder:text-[color:var(--color-text-faint)] focus:outline-none focus:border-[color:var(--color-label)]';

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
