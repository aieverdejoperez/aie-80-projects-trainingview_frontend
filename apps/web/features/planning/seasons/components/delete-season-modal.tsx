'use client';

// delete-season-modal.tsx — modal de confirmación para eliminar una temporada.
//
// Modal canónico (Radix Dialog: focus-trap + Escape + portal automáticos).
// Muestra el nombre de la temporada y el del objetivo principal, junto con
// el desglose automático de macrociclos, mesociclos y semanas.
//
// Copy 100% useDict (7 locales via PLANNING_DICTIONARIES), color 100% tokens var(--*).

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { Button, Icon } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useActivePlanQuery } from '../api/queries';
import { useSeasonStore } from '../season-store';

export interface DeleteSeasonModalProps {
  seasonId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  submitting: boolean;
  submitError: boolean;
  onConfirm: (seasonId: string) => void;
}

function interpolate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_match, key) =>
    key in values ? String(values[key]) : `{${key}}`,
  );
}

export function DeleteSeasonModal({
  seasonId,
  open,
  onOpenChange,
  submitting,
  submitError,
  onConfirm,
}: DeleteSeasonModalProps) {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const td = t.delete_modal;

  // Retrieve the season details from cache
  const seasons = useSeasonStore((s) => s.seasons);
  const cachedSeason = seasons.find((s) => s.id === seasonId);

  // Fetch the active plan details for macro/meso/micro counts
  const { data: planData } = useActivePlanQuery(seasonId || '');

  const seasonName = cachedSeason?.name || planData?.name || '';
  const objectiveName = planData?.target_event || '';
  const displayName = objectiveName ? `${seasonName} — ${objectiveName}` : seasonName;

  // Derive counts
  const macroCount = planData?.macrocycles.length ?? 0;
  const mesoCount =
    planData?.macrocycles.reduce((acc, m) => acc + (m.mesocycles?.length ?? 0), 0) ?? 0;
  const weekCount =
    planData?.macrocycles.reduce((acc, m) => {
      return (
        acc + (m.mesocycles?.reduce((sum, meso) => sum + (meso.microcycles?.length ?? 0), 0) ?? 0)
      );
    }, 0) ?? 0;

  const handleConfirm = () => {
    if (seasonId) {
      onConfirm(seasonId);
    }
  };

  const message = interpolate(td.message_template, {
    name: displayName,
    macrocycles: macroCount,
    mesocycles: mesoCount,
    weeks: weekCount,
  });

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          className={cn(
            'fixed left-1/2 top-1/2 z-50 w-[min(420px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)] text-center outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
          data-component-id="CMP-R013-Seasons-DeleteModal"
        >
          {/* Trash Icon inside a soft red circle */}
          <div className="mx-auto mb-4 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-red-50 text-[color:var(--color-danger)]">
            <Icon name="trash" size={32} className="text-[color:var(--color-danger)]" />
          </div>

          {/* Title */}
          <Dialog.Title className="mb-2 text-xl font-bold text-[color:var(--color-text-strong)]">
            {td.title}
          </Dialog.Title>

          {/* Subtitle / Description */}
          <Dialog.Description className="mb-6 text-sm leading-relaxed text-[color:var(--color-text-muted)] font-medium">
            {message}
          </Dialog.Description>

          {/* Error Message */}
          {submitError ? (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[color:var(--color-danger-strong)]"
            >
              {td.error_delete}
            </div>
          ) : null}

          {/* Footer Buttons */}
          <div className="flex items-center justify-center gap-3">
            <Dialog.Close asChild>
              <Button
                eventId="planning.season.delete.cancel"
                type="button"
                variant="ghost"
                size="md"
                disabled={submitting}
                className="flex-1 rounded-full px-5 py-2 hover:bg-slate-100 text-sm font-semibold border border-slate-200"
              >
                {td.cancel}
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.season.delete.submit"
              type="button"
              variant="primary"
              size="md"
              loading={submitting}
              onClick={handleConfirm}
              className="flex-1 rounded-full bg-[color:var(--color-danger)] text-white hover:bg-red-700 font-bold px-6 shadow-none"
            >
              {submitting ? td.submitting : td.submit}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
