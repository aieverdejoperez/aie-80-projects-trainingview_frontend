'use client';

// new-season-modal.tsx — alta MÍNIMA de temporada (F2; el formulario completo es F3).
//
// Modal canónico (Radix Dialog: focus-trap + Escape + portal automáticos), mismo
// patrón que features/onboarding/components/skip-modal.tsx y el calendario. Recoge
// los 4 campos mínimos (nombre · fecha inicio · fecha fin · modelo de periodización)
// con validación básica (nombre requerido, fin > inicio). Al guardar llama
// useCreateSeasonMutation; el container cierra el modal, invalida el listado y navega
// a la temporada creada con el id devuelto.
//
// Copy 100% useDict (7 locales via PLANNING_DICTIONARIES), color 100% tokens var(--*).
// NOTA: este modal vive en la capa de componentes del feature (no es un *-view puro:
// gestiona estado de formulario local). El alta completa (sport, asignación, objetivo,
// reparto multideporte) llega en F3 — aquí `sport` se fija al valor por defecto.

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useState } from 'react';

import type { PeriodizationModel } from '../api/contracts/_shared';
import type { SeasonCreateRequest } from '../api/contracts/season-create.contract';

// Sport por defecto del alta mínima (F3 añade el selector de deporte). `running` es
// el deporte más común del board; el contrato exige `sport` (no opcional).
const DEFAULT_SPORT = 'running' as const;

const MODEL_OPTIONS: ReadonlyArray<PeriodizationModel> = [
  '3:1',
  '4:1',
  'atr',
  'lineal',
  'ondulante',
];

export interface NewSeasonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  /** Error de envío (la mutación falló) — el modal muestra el mensaje traducido. */
  submitError: boolean;
  /** El padre construye el body, llama a la mutación y navega on success. */
  onSubmit: (body: SeasonCreateRequest) => void;
}

export function NewSeasonModal({
  open,
  onOpenChange,
  submitting,
  submitError,
  onSubmit,
}: NewSeasonModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const tm = t.new_modal;

  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [model, setModel] = useState<PeriodizationModel>('3:1');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Reset al abrir (formulario limpio cada vez que se reabre).
  useEffect(() => {
    if (open) {
      setName('');
      setStartDate('');
      setEndDate('');
      setModel('3:1');
      setValidationError(null);
    }
  }, [open]);

  const modelLabel = (m: PeriodizationModel): string => {
    switch (m) {
      case '3:1':
        return t.model_3_1;
      case '4:1':
        return t.model_4_1;
      case 'atr':
        return t.model_atr;
      case 'lineal':
        return t.model_lineal;
      case 'ondulante':
        return t.model_ondulante;
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError(tm.error_name_required);
      return;
    }
    if (!startDate || !endDate || endDate <= startDate) {
      setValidationError(tm.error_dates_order);
      return;
    }
    setValidationError(null);

    // Body = SeasonCreateRequest (identidad de la TEMPORADA; `mode` es del plan
    // y lo fija el backend al auto-crear la planificación maestra).
    onSubmit({
      name: trimmedName,
      sport: DEFAULT_SPORT,
      start_date: startDate,
      end_date: endDate,
      periodization_model: model,
      status: 'borrador',
    });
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
          data-component-id="CMP-R013-Seasons-NewModal"
        >
          <header className="mb-5 flex items-start justify-between gap-3">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold tracking-normal text-[color:var(--color-text-strong)]">
                {tm.title}
              </Dialog.Title>
              <Dialog.Description className="text-sm leading-normal text-[color:var(--color-text-muted)]">
                {tm.subtitle}
              </Dialog.Description>
            </div>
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
            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="new-season-name">{tm.name_label}</FieldLabel>
              <input
                id="new-season-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tm.name_placeholder}
                autoFocus
                className={fieldClass}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="new-season-start">{tm.start_label}</FieldLabel>
                <input
                  id="new-season-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <FieldLabel htmlFor="new-season-end">{tm.end_label}</FieldLabel>
                <input
                  id="new-season-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={fieldClass}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldLabel htmlFor="new-season-model">{tm.model_label}</FieldLabel>
              <select
                id="new-season-model"
                value={model}
                onChange={(e) => setModel(e.target.value as PeriodizationModel)}
                className={fieldClass}
              >
                {MODEL_OPTIONS.map((m) => (
                  <option key={m} value={m}>
                    {modelLabel(m)}
                  </option>
                ))}
              </select>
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
                  eventId="planning.season.create.cancel"
                  type="button"
                  variant="ghost"
                  size="md"
                  disabled={submitting}
                >
                  {tm.cancel}
                </Button>
              </Dialog.Close>
              <Button
                eventId="planning.season.create.submit"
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
  'h-10 w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-sm text-[color:var(--color-text)] outline-none transition focus-visible:border-[color:var(--color-primary)] placeholder:text-[color:var(--color-text-faint)]';

function FieldLabel({ htmlFor, children }: { htmlFor: string; children: React.ReactNode }) {
  return (
    <label
      htmlFor={htmlFor}
      className="text-xs font-semibold text-[color:var(--color-text-strong)]"
    >
      {children}
    </label>
  );
}
