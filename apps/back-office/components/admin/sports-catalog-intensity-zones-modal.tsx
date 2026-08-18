'use client';

import type {
  Discipline,
  Exercise,
  IntensityProfile,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon, IntensityZonesMatrixTable, type MatrixSubzoneRow } from '@shared/ui';
import { useId } from 'react';
import { useSportsCatalogIntensityZones } from './use-sports-catalog-intensity-zones';

interface SportsCatalogIntensityZonesModalProps {
  /** Modalidad o ejercicio cuyas zonas se editan. Es el mismo par que abre el modal. */
  target: Discipline | Exercise | IntensityProfile;
  type: 'exercise' | 'discipline' | 'intensityProfile';
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SportsCatalogIntensityZonesModal({
  target,
  type,
  open,
  onOpenChange,
}: SportsCatalogIntensityZonesModalProps) {
  const t = useDict(sportsCatalogDict);
  const titleId = useId();

  const {
    orderedRows,
    mappedMetrics,
    mappedGroups,
    collapsedZones,
    activeCell,
    activeDraft,
    loading,
    saving,
    isBusy,
    error,
    fieldError,
    hasMetrics,
    intensityProfiles,
    handleSave,
    handleLoadProfile,
    toggleZone,
    addZoneGroup,
    addSubzone,
    removeRow,
    updateCellDraft,
    startEditingCell,
    setActiveDraft,
    commitEditingCell,
    cancelEditingCell,
  } = useSportsCatalogIntensityZones({
    target,
    type,
    open,
    onOpenChange,
    t,
  });

  const heading = t.intensityZones.title;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] transition-opacity" />
        <Dialog.Content
          aria-labelledby={titleId}
          className="fixed left-1/2 top-1/2 z-50 flex h-[90vh] max-h-[860px] w-[95vw] max-w-[1080px] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-2xl outline-none"
        >
          <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
            <div className="min-w-0">
              <Dialog.Title
                id={titleId}
                className="font-[family-name:var(--font-display)] text-[17px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]"
              >
                {heading}
              </Dialog.Title>
              <Dialog.Description className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
                {target.name}
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Cerrar"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)] cursor-pointer"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </header>

          <div className="flex min-h-0 flex-1 flex-col overflow-y-auto w-full max-w-full">
            <IntensityZonesMatrixTable
              metrics={mappedMetrics}
              groups={mappedGroups}
              subzoneCount={orderedRows.length}
              collapsed={collapsedZones}
              editingCellId={activeCell ? `${activeCell.rowId}__${activeCell.metricId}` : null}
              editValue={{
                lowerValue: activeDraft.from,
                upperValue: activeDraft.to,
              }}
              cellError={fieldError}
              actionError={fieldError || error}
              busy={isBusy}
              loading={loading}
              titleOverride={null}
              subtitleOverride={null}
              showFooter={false}
              headerControls={
                type !== 'intensityProfile' && intensityProfiles.rows.length > 0 ? (
                  <select
                    className="h-9 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[12px] text-[color:var(--color-text-strong)] outline-none transition-colors focus:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                    onChange={(e) => {
                      handleLoadProfile(e.target.value);
                      e.target.value = '';
                    }}
                    defaultValue=""
                    disabled={isBusy}
                  >
                    <option value="" disabled>
                      Cargar perfil de intensidad...
                    </option>
                    {intensityProfiles.rows.map((profile) => (
                      <option key={profile.id} value={profile.id}>
                        {profile.name}
                      </option>
                    ))}
                  </select>
                ) : null
              }
              onToggleGroup={toggleZone}
              onAddZone={() => addZoneGroup()}
              onAddSubzone={(zNum: number) => addSubzone(zNum)}
              onDeleteRow={(r: MatrixSubzoneRow) => removeRow(r.id)}
              onCellChange={(rowId, metricId, value) => updateCellDraft(rowId, metricId, value)}
              onOpenCell={(rowId: string, metricId: string) => startEditingCell(rowId, metricId)}
              onEditValue={(draft: {
                lowerValue: string;
                upperValue: string;
              }) => setActiveDraft({ from: draft.lowerValue, to: draft.upperValue })}
              onCommitCell={() => commitEditingCell()}
              onCancelCell={cancelEditingCell}
            />
          </div>

          <footer className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-5 py-4">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={saving}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
              >
                {t.intensityZones.form.cancel}
              </button>
            </Dialog.Close>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={isBusy || !hasMetrics || orderedRows.length === 0}
              className="rounded-md bg-[color:var(--color-primary)] px-4 py-2 text-[12px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ color: 'var(--color-on-primary)' }}
            >
              {saving ? t.intensityZones.form.saving : t.intensityZones.form.save}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
