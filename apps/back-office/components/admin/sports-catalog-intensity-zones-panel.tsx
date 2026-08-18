'use client';

import type {
  Discipline,
  Exercise,
  IntensityProfile,
} from '@/features/admin/api/contracts/sports-catalog.contract';
import { sportsCatalogDict, useDict } from '@/lib/i18n-admin';
import { Icon, IntensityZonesMatrixTable, type MatrixSubzoneRow } from '@shared/ui';
import { useSportsCatalogIntensityZones } from './use-sports-catalog-intensity-zones';

interface SportsCatalogIntensityZonesPanelProps {
  target: Discipline | Exercise | IntensityProfile;
  type: 'exercise' | 'discipline' | 'intensityProfile';
  onClose: () => void;
}

export function SportsCatalogIntensityZonesPanel({
  target,
  type,
  onClose,
}: SportsCatalogIntensityZonesPanelProps) {
  const t = useDict(sportsCatalogDict);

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
    open: true,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
    t,
  });

  const heading = t.intensityZones.title;

  return (
    <div className="flex flex-col overflow-hidden rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-md transition-all w-full max-w-full">
      {/* Cabecera del desplegable inline */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/50 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex size-7 items-center justify-center rounded-lg bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary-deep)] font-bold text-xs">
            <Icon name="sliders" size={15} strokeWidth={2.2} />
          </span>
          <div className="min-w-0">
            <h3 className="truncate font-[family-name:var(--font-display)] text-[15px] font-semibold leading-tight text-[color:var(--color-text-strong)]">
              {heading} — <span className="text-[color:var(--color-primary)]">{target.name}</span>
            </h3>
            <p className="truncate text-[12px] text-[color:var(--color-text-muted)]">
              {t.intensityZones.listSubtitle}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar zonas"
          className="flex h-8 items-center gap-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] cursor-pointer"
        >
          <Icon name="x" size={14} strokeWidth={2.25} />
          <span>Cerrar</span>
        </button>
      </header>

      {/* Editor matricial responsivo */}
      <div className="min-h-0 flex-1 overflow-x-auto p-2 sm:p-4 max-w-full">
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

      {/* Pie de acciones del desplegable */}
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/30 px-4 py-3 sm:px-6">
        <span className="text-[12px] text-[color:var(--color-text-muted)]">
          {fieldError || error ? (
            <span className="font-semibold text-[color:var(--color-danger)]">
              {fieldError || error}
            </span>
          ) : (
            'Los cambios en las zonas se aplican al pulsar Guardar zonas.'
          )}
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60 cursor-pointer"
          >
            {t.intensityZones.form.cancel}
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={isBusy || !hasMetrics || orderedRows.length === 0}
            className="rounded-md bg-[color:var(--color-primary)] px-4 py-1.5 text-[12px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            style={{ color: 'var(--color-on-primary)' }}
          >
            {saving ? t.intensityZones.form.saving : t.intensityZones.form.save}
          </button>
        </div>
      </footer>
    </div>
  );
}
