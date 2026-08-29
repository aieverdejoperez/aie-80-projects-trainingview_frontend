'use client';

// edit-mesocycle-modal.tsx — modal F3 de edición de un mesociclo.
// figma-frame: 16101:8277
//
// Mismo patrón Radix Dialog que edit-macrocycle-modal.tsx. Recibe el mesociclo
// inicial, pre-rellena el formulario y emite `onSubmit(patch)` (PATCH parcial).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';

import type { MesoType } from '../api/contracts/_shared';
import type { Mesocycle } from '../api/contracts/_shared';
import type { UpdateMesocycleRequest } from '../api/contracts/planning-cycle-actions.contract';

const MESO_TYPES: ReadonlyArray<MesoType> = [
  'preparation_general',
  'preparation_specific',
  'pre_competition',
  'competition',
  'transition',
  'recovery',
];

export interface EditMesocycleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Mesociclo a editar (pre-rellena el formulario). */
  initialData: Mesocycle | null;
  submitting: boolean;
  submitError: boolean;
  onSubmit: (mesoId: string, patch: UpdateMesocycleRequest) => void;
}

export function EditMesocycleModal({
  open,
  onOpenChange,
  initialData,
  submitting,
  submitError,
  onSubmit,
}: EditMesocycleModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const d = t.detail;
  const tm = d.edit_meso;

  const [name, setName] = useState('');
  const [type, setType] = useState<MesoType>('preparation_general');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [focusLabel, setFocusLabel] = useState('');
  const [objectives, setObjectives] = useState('');
  const [targetNeuromuscularPct, setTargetNeuromuscularPct] = useState<number | ''>('');
  const [targetCardiovascularPct, setTargetCardiovascularPct] = useState<number | ''>('');
  const [targetMetabolicPct, setTargetMetabolicPct] = useState<number | ''>('');
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open && initialData) {
      setName(initialData.name ?? '');
      setType(initialData.type ?? 'preparation_general');
      setStartDate(initialData.start_date ?? '');
      setEndDate(initialData.end_date ?? '');
      setFocusLabel(initialData.focus_label ?? '');
      setObjectives(Array.isArray(initialData.objectives) ? initialData.objectives.join('\n') : '');
      setTargetNeuromuscularPct(initialData.target_neuromuscular_pct ?? '');
      setTargetCardiovascularPct(initialData.target_cardiovascular_pct ?? '');
      setTargetMetabolicPct(initialData.target_metabolic_pct ?? '');
      setValidationError(null);
    }
  }, [open, initialData]);

  const mesoTypeLabel = (mt: MesoType): string => {
    switch (mt) {
      case 'preparation_general':
        return d.meso_type_prep_general;
      case 'preparation_specific':
        return d.meso_type_prep_specific;
      case 'pre_competition':
        return d.meso_type_pre_competition;
      case 'competition':
        return d.meso_type_competition;
      case 'transition':
        return d.meso_type_transition;
      case 'recovery':
        return d.meso_type_recovery;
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

    const neuro = Number(targetNeuromuscularPct) || 0;
    const cardio = Number(targetCardiovascularPct) || 0;
    const meta = Number(targetMetabolicPct) || 0;
    if (
      targetNeuromuscularPct !== '' ||
      targetCardiovascularPct !== '' ||
      targetMetabolicPct !== ''
    ) {
      if (neuro + cardio + meta !== 100) {
        setValidationError('La suma de % de carga debe ser exactamente 100%');
        return;
      }
    }

    setValidationError(null);

    const patch: UpdateMesocycleRequest = {
      name: trimmedName,
      type,
      ...(startDate ? { start_date: startDate } : {}),
      ...(endDate ? { end_date: endDate } : {}),
      ...(focusLabel.trim() ? { focus_label: focusLabel.trim() } : {}),
      objectives: objectives
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      target_neuromuscular_pct: targetNeuromuscularPct === '' ? undefined : neuro,
      target_cardiovascular_pct: targetCardiovascularPct === '' ? undefined : cardio,
      target_metabolic_pct: targetMetabolicPct === '' ? undefined : meta,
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
            'fixed left-1/2 top-1/2 z-50 w-[min(480px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
          data-component-id="CMP-R013-EditMesocycleModal"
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
              <FieldLabel htmlFor="edit-meso-name">{tm.name_label}</FieldLabel>
              <input
                id="edit-meso-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={fieldClass}
              />
            </div>

            {/* Tipo */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="edit-meso-type">{tm.type_label}</FieldLabel>
              <select
                id="edit-meso-type"
                value={type}
                onChange={(e) => setType(e.target.value as MesoType)}
                className={fieldClass}
              >
                {MESO_TYPES.map((mt) => (
                  <option key={mt} value={mt}>
                    {mesoTypeLabel(mt)}
                  </option>
                ))}
              </select>
            </div>

            {/* Fechas */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-meso-start">{tm.start_label}</FieldLabel>
                <input
                  id="edit-meso-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="edit-meso-end">{tm.end_label}</FieldLabel>
                <input
                  id="edit-meso-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            {/* Focus label */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="edit-meso-focus">{tm.focus_field_label}</FieldLabel>
              <input
                id="edit-meso-focus"
                type="text"
                value={focusLabel}
                onChange={(e) => setFocusLabel(e.target.value)}
                className={fieldClass}
              />
            </div>

            {/* Objetivos (uno por línea) */}
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="edit-meso-objectives">{tm.objectives_label}</FieldLabel>
              <textarea
                id="edit-meso-objectives"
                value={objectives}
                onChange={(e) => setObjectives(e.target.value)}
                rows={3}
                className={cn(fieldClass, 'resize-none')}
              />
            </div>

            {/* Reparto de Carga Tridimensional */}
            <div className="flex flex-col gap-1.5 border-t border-[color:var(--color-border-soft)] pt-4 mt-2">
              <FieldLabel>Reparto de Carga (%)</FieldLabel>
              <div className="grid grid-cols-3 gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-3xs text-[color:var(--color-text-muted)] uppercase tracking-wider">
                    Neuromuscular
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={targetNeuromuscularPct}
                    onChange={(e) =>
                      setTargetNeuromuscularPct(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={fieldClass}
                    placeholder="0"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-3xs text-[color:var(--color-text-muted)] uppercase tracking-wider">
                    Cardiovascular
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={targetCardiovascularPct}
                    onChange={(e) =>
                      setTargetCardiovascularPct(
                        e.target.value === '' ? '' : Number(e.target.value),
                      )
                    }
                    className={fieldClass}
                    placeholder="0"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-3xs text-[color:var(--color-text-muted)] uppercase tracking-wider">
                    Metabólica
                  </span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={targetMetabolicPct}
                    onChange={(e) =>
                      setTargetMetabolicPct(e.target.value === '' ? '' : Number(e.target.value))
                    }
                    className={fieldClass}
                    placeholder="0"
                  />
                </div>
              </div>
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
