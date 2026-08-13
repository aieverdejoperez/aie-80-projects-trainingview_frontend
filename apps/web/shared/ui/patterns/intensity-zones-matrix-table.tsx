'use client';

import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/shared/ui/primitives/button';
import type React from 'react';

export interface MatrixMetricColumn {
  id: string;
  code: string;
  name: string;
  unit?: string | null;
}

export interface RangeBoundaryValue {
  lowerValue: string | number | null;
  upperValue: string | number | null;
}

export interface MatrixSubzoneRow {
  id: string;
  zoneNumber: number;
  sequenceOrder: number;
  subzoneCode?: string | null;
  label: string;
  metricValues: Record<string, RangeBoundaryValue>;
}

export interface MatrixZoneGroup {
  zoneNumber: number;
  rows: MatrixSubzoneRow[];
}

export interface RangeDraft {
  lowerValue: string;
  upperValue: string;
}

export interface IntensityZonesMatrixTableStrings {
  zones_panel_title?: string;
  zones_rule_hint?: string;
  zones_table_title?: string;
  zones_summary_zone?: string;
  zones_summary_zones?: string;
  zones_summary_subzone?: string;
  zones_summary_subzones?: string;
  zones_summary_metric?: string;
  zones_summary_metrics?: string;
  zones_summary_pending?: string;
  zones_add_zone?: string;
  zones_add_subzone?: string;
  zones_column_zone?: string;
  zones_expand_zone?: string;
  zones_collapse_zone?: string;
  zones_delete_row?: string;
  zones_delete_zone_confirm?: string;
  zones_edit_cell?: string;
  zones_open_boundary_hint?: string;
  zones_lower_label?: string;
  zones_upper_label?: string;
  zones_apply_cell?: string;
  zones_cancel_cell?: string;
  zones_overlap_warning?: string;
  zones_unsaved?: string;
  zones_saved?: string;
  zones_footer_hint?: string;
  zones_discard_all?: string;
  zones_save_all?: string;
  zones_saving?: string;
  zones_number_invalid?: string;
  zones_empty?: string;
  zones_loading?: string;
}

const DEFAULT_STRINGS: Required<IntensityZonesMatrixTableStrings> = {
  zones_panel_title: 'Configuración de zonas de intensidad',
  zones_rule_hint:
    'Las letras (A, B, C...) se asignan según la posición en la zona: Z1A es la primera subzona, Z1B la segunda. Al borrar una subzona, las letras se ajustan solas.',
  zones_table_title: 'Perfiles de zonas',
  zones_summary_zone: 'zona',
  zones_summary_zones: 'zonas',
  zones_summary_subzone: 'subzona',
  zones_summary_subzones: 'subzonas',
  zones_summary_metric: 'métrica',
  zones_summary_metrics: 'métricas',
  zones_summary_pending: 'cambios pendientes',
  zones_add_zone: 'Añadir zona',
  zones_add_subzone: 'Subzona',
  zones_column_zone: 'Zona',
  zones_expand_zone: 'Desplegar zona',
  zones_collapse_zone: 'Plegar zona',
  zones_delete_row: 'Eliminar',
  zones_delete_zone_confirm: 'Eliminar última subzona borrará la zona',
  zones_edit_cell: 'Editar rango',
  zones_open_boundary_hint: 'Haz clic para editar los límites inferior y superior',
  zones_lower_label: 'Desde',
  zones_upper_label: 'Hasta',
  zones_apply_cell: 'Aplicar rango',
  zones_cancel_cell: 'Cancelar edición',
  zones_overlap_warning: 'Solapes y rangos invertidos son aviso, no bloqueo.',
  zones_unsaved: 'Sin guardar',
  zones_saved: 'Guardado',
  zones_footer_hint: 'Los cambios se guardan al pulsar Guardar zonas.',
  zones_discard_all: 'Descartar todo',
  zones_save_all: 'Guardar zonas',
  zones_saving: 'Guardando...',
  zones_number_invalid: 'Introduce un número válido',
  zones_empty: 'No hay zonas de intensidad configuradas.',
  zones_loading: 'Cargando zonas...',
};

export function zonePillStyle(zoneNumber: number): React.CSSProperties {
  const hasToken = zoneNumber >= 1 && zoneNumber <= 5;
  return {
    backgroundColor: hasToken ? `var(--color-zone-${zoneNumber})` : 'var(--color-border)',
    color: zoneNumber >= 4 && hasToken ? 'var(--color-surface)' : 'var(--color-on-zone)',
  };
}

export function formatMatrixRange(
  range: RangeBoundaryValue | undefined,
  draft?: RangeDraft,
): string {
  if (!range && !draft) return '—';
  const lower = draft
    ? draft.lowerValue.trim()
    : range?.lowerValue !== null && range?.lowerValue !== undefined
      ? String(range.lowerValue).trim()
      : '';
  const upper = draft
    ? draft.upperValue.trim()
    : range?.upperValue !== null && range?.upperValue !== undefined
      ? String(range.upperValue).trim()
      : '';
  if (lower === '' && upper === '') return '—';
  if (lower === '') return `< ${upper}`;
  if (upper === '') return `≥ ${lower}`;
  return `${lower} – ${upper}`;
}

export interface IntensityZonesMatrixTableProps {
  metrics: MatrixMetricColumn[];
  groups: MatrixZoneGroup[];
  subzoneCount: number;
  dirtyCount?: number;
  collapsed?: number[];
  drafts?: Record<string, Record<string, RangeDraft>>;
  editingCellId?: string | null;
  editValue?: RangeDraft;
  cellError?: string | null;
  actionError?: string | null;
  saved?: boolean;
  warn?: boolean;
  busy?: boolean;
  loading?: boolean;
  strings?: IntensityZonesMatrixTableStrings;

  headerControls?: React.ReactNode;
  titleOverride?: React.ReactNode;
  subtitleOverride?: React.ReactNode;
  showFooter?: boolean;

  onToggleGroup?: (zoneNumber: number) => void;
  onAddZone?: () => void;
  onAddSubzone?: (zoneNumber: number) => void;
  onDeleteRow?: (row: MatrixSubzoneRow) => void;
  onOpenCell?: (rowId: string, metricCode: string, initialDraft: RangeDraft) => void;
  onEditValue?: (draft: RangeDraft) => void;
  onCommitCell?: (rowId: string, metricCode: string) => void;
  onCancelCell?: () => void;
  onSaveAll?: () => void;
  onDiscardAll?: () => void;

  getCellId?: (rowId: string, metricCode: string) => string;
}

export function IntensityZonesMatrixTable({
  metrics,
  groups,
  subzoneCount,
  dirtyCount = 0,
  collapsed = [],
  drafts = {},
  editingCellId = null,
  editValue = { lowerValue: '', upperValue: '' },
  cellError = null,
  actionError = null,
  saved = false,
  warn = false,
  busy = false,
  loading = false,
  strings = {},

  headerControls,
  titleOverride,
  subtitleOverride,
  showFooter = true,

  onToggleGroup,
  onAddZone,
  onAddSubzone,
  onDeleteRow,
  onOpenCell,
  onEditValue,
  onCommitCell,
  onCancelCell,
  onSaveAll,
  onDiscardAll,

  getCellId = (rowId, metricCode) => `${rowId}__${metricCode}`,
}: IntensityZonesMatrixTableProps) {
  const t = { ...DEFAULT_STRINGS, ...strings };
  const gridTemplate = `76px repeat(${Math.max(metrics.length, 1)}, 208px) 44px`;

  const summary = [
    `${groups.length} ${groups.length === 1 ? t.zones_summary_zone : t.zones_summary_zones}`,
    `${subzoneCount} ${subzoneCount === 1 ? t.zones_summary_subzone : t.zones_summary_subzones}`,
    `${metrics.length} ${metrics.length === 1 ? t.zones_summary_metric : t.zones_summary_metrics}`,
  ].join(' · ');

  return (
    <div className="flex flex-col overflow-hidden">
      {(titleOverride || subtitleOverride) && (
        <header className="flex flex-col gap-[3px] px-7 pb-3 pt-4">
          {titleOverride && (
            <h3 className="truncate text-[17px] font-black leading-[1.4] text-[color:var(--color-text-strong)]">
              {titleOverride}
            </h3>
          )}
          {subtitleOverride && (
            <p className="truncate text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
              {subtitleOverride}
            </p>
          )}
        </header>
      )}

      <p className="bg-[color:var(--color-surface-muted)] px-7 py-2 text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
        {t.zones_rule_hint}
      </p>

      <div className="flex flex-wrap items-center gap-3 px-7 pb-2.5 pt-3">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="text-sm font-bold leading-[1.4] text-[color:var(--color-text-strong)]">
            {t.zones_table_title}
          </span>
          <span className="text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
            {summary}
            {dirtyCount > 0 ? ` · ${dirtyCount} ${t.zones_summary_pending}` : ''}
          </span>
        </div>

        {headerControls}

        {onAddZone && (
          <button
            type="button"
            data-event-id="performance.zones.zone.add"
            disabled={busy}
            onClick={onAddZone}
            className="inline-flex shrink-0 items-center gap-[7px] rounded-full border border-[color:var(--color-text-strong)] py-2 pl-3.5 pr-4 text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:opacity-45"
          >
            <Icon name="plus" size={14} strokeWidth={2.6} />
            <span className="text-[12.5px] font-bold leading-[1.4]">{t.zones_add_zone}</span>
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-7 pb-1">
        {loading ? (
          <p className="rounded-[10px] border border-dashed border-[color:var(--color-card-border)] px-3 py-6 text-center text-xs text-[color:var(--color-text-muted)]">
            {t.zones_loading}
          </p>
        ) : groups.length === 0 ? (
          <p className="rounded-[10px] border border-dashed border-[color:var(--color-card-border)] px-3 py-6 text-center text-xs text-[color:var(--color-text-muted)]">
            {t.zones_empty}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <div className="min-w-max">
              <div
                className="grid items-center rounded-[10px] bg-[color:var(--color-surface-muted)] px-3 py-1.5"
                style={{ gridTemplateColumns: gridTemplate }}
              >
                <span className="justify-self-end pr-3.5 text-[10px] font-bold uppercase leading-[1.4] tracking-wide text-[color:var(--color-label)]">
                  {t.zones_column_zone}
                </span>
                {metrics.map((metric) => (
                  <span key={metric.code || metric.id} className="flex items-center gap-1 pr-2.5">
                    <span className="truncate text-[10px] font-bold uppercase leading-[1.4] tracking-wide text-[color:var(--color-label)]">
                      {metric.name}
                    </span>
                    {metric.unit && (
                      <span className="shrink-0 font-mono text-[10px] leading-[1.4] text-[color:var(--color-label)]">
                        {metric.unit}
                      </span>
                    )}
                  </span>
                ))}
                <span aria-hidden />
              </div>

              {groups.map((group) => {
                const isCollapsed = collapsed.includes(group.zoneNumber);
                const count = group.rows.length;
                const countLabel = `${count} ${count === 1 ? t.zones_summary_subzone : t.zones_summary_subzones}`;

                return (
                  <section key={group.zoneNumber} data-zone-group={group.zoneNumber}>
                    <div className="flex items-center gap-2.5 px-3 pb-1.5 pt-2">
                      <button
                        type="button"
                        aria-expanded={!isCollapsed}
                        aria-label={isCollapsed ? t.zones_expand_zone : t.zones_collapse_zone}
                        onClick={() => onToggleGroup?.(group.zoneNumber)}
                        className="inline-flex size-5 shrink-0 items-center justify-center text-[color:var(--color-label)] transition-colors hover:text-[color:var(--color-text-strong)]"
                      >
                        <Icon
                          name={isCollapsed ? 'chevron-right' : 'chevron-down'}
                          size={18}
                          strokeWidth={2.2}
                        />
                      </button>
                      <span
                        style={zonePillStyle(group.zoneNumber)}
                        className="inline-flex h-[26px] w-[34px] shrink-0 items-center justify-center rounded-lg text-[12.5px] font-black leading-[1.4]"
                      >
                        {`Z${group.zoneNumber}`}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12.5px] leading-[1.4] text-[color:var(--color-text-muted)]">
                        {countLabel}
                      </span>
                      {onAddSubzone && (
                        <button
                          type="button"
                          data-event-id="performance.zones.subzone.add"
                          disabled={busy}
                          onClick={() => onAddSubzone(group.zoneNumber)}
                          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] py-1 pl-2.5 pr-3 text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] disabled:opacity-45"
                        >
                          <Icon name="plus" size={16} strokeWidth={2.2} />
                          <span className="text-[11.5px] font-bold leading-[1.4]">
                            {t.zones_add_subzone}
                          </span>
                        </button>
                      )}
                    </div>

                    {!isCollapsed &&
                      group.rows.map((row) => (
                        <div
                          key={row.id || `${row.zoneNumber}-${row.sequenceOrder}`}
                          className="grid items-center px-3 py-[3px]"
                          style={{ gridTemplateColumns: gridTemplate }}
                          data-zone-number={row.zoneNumber}
                          data-subzone-index={row.sequenceOrder}
                          data-subzone-label={row.label}
                        >
                          <span className="justify-self-end truncate pr-3.5 text-[13px] font-bold leading-[1.4] text-[color:var(--color-text-strong)]">
                            {row.label}
                          </span>

                          {metrics.map((metric) => {
                            const metricKey = metric.code || metric.id;
                            const range = row.metricValues[metricKey];
                            const cellId = getCellId(row.id, metricKey);
                            const isEditing = editingCellId === cellId;

                            return (
                              <div key={metricKey} className="self-start pr-2.5">
                                {range !== undefined ? (
                                  <MatrixMetricCell
                                    range={range}
                                    cellLabel={`${metric.name} · ${row.label}`}
                                    draft={drafts[row.id]?.[metricKey]}
                                    editing={isEditing}
                                    editValue={editValue}
                                    cellError={cellError}
                                    disabled={busy}
                                    strings={t}
                                    onOpen={() => {
                                      const currentDraft: RangeDraft = drafts[row.id]?.[
                                        metricKey
                                      ] ?? {
                                        lowerValue:
                                          range.lowerValue !== null &&
                                          range.lowerValue !== undefined
                                            ? String(range.lowerValue)
                                            : '',
                                        upperValue:
                                          range.upperValue !== null &&
                                          range.upperValue !== undefined
                                            ? String(range.upperValue)
                                            : '',
                                      };
                                      onOpenCell?.(row.id, metricKey, currentDraft);
                                    }}
                                    onEditValue={onEditValue}
                                    onCommit={() => onCommitCell?.(row.id, metricKey)}
                                    onCancel={onCancelCell}
                                  />
                                ) : (
                                  <span className="flex h-[30px] items-center justify-center rounded-[9px] border border-dashed border-[color:var(--color-card-border)] font-mono text-[13px] text-[color:var(--color-label)]">
                                    —
                                  </span>
                                )}
                              </div>
                            );
                          })}

                          <span className="flex h-7 items-center justify-end">
                            {onDeleteRow && (
                              <button
                                type="button"
                                data-event-id="performance.zones.row.delete"
                                disabled={busy}
                                onClick={() => onDeleteRow(row)}
                                aria-label={`${t.zones_delete_row} · ${row.label}`}
                                title={count === 1 ? t.zones_delete_zone_confirm : undefined}
                                className="inline-flex size-7 items-center justify-center rounded-lg border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-danger)] hover:text-[color:var(--color-danger)] disabled:opacity-45"
                              >
                                <Icon name="trash" size={16} strokeWidth={2} />
                              </button>
                            )}
                          </span>
                        </div>
                      ))}

                    <div className="h-px bg-[color:var(--color-border-soft)]" aria-hidden />
                  </section>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {showFooter && (
        <footer className="flex flex-wrap items-center gap-2.5 border-t border-[color:var(--color-border-soft)] px-7 pb-3 pt-3">
          <p
            aria-live="polite"
            className={cn(
              'min-w-0 flex-1 text-xs leading-[1.4]',
              actionError
                ? 'text-[color:var(--color-danger)]'
                : saved
                  ? 'text-[color:var(--color-success)]'
                  : warn
                    ? 'text-[color:var(--color-warn)]'
                    : 'text-[color:var(--color-label)]',
            )}
          >
            {actionError ??
              (saved
                ? t.zones_saved
                : warn
                  ? t.zones_overlap_warning
                  : dirtyCount > 0
                    ? t.zones_unsaved
                    : t.zones_footer_hint)}
          </p>
          {dirtyCount > 0 && onDiscardAll && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              eventId="performance.zones.discard"
              disabled={busy}
              onClick={onDiscardAll}
            >
              {t.zones_discard_all}
            </Button>
          )}
          {onSaveAll && (
            <Button
              type="button"
              size="sm"
              variant="primary"
              eventId="performance.zones.save"
              disabled={dirtyCount === 0 || busy}
              onClick={onSaveAll}
            >
              {busy ? t.zones_saving : t.zones_save_all}
            </Button>
          )}
        </footer>
      )}
    </div>
  );
}

function MatrixMetricCell({
  range,
  cellLabel,
  draft,
  editing,
  editValue,
  cellError,
  disabled,
  strings,
  onOpen,
  onEditValue,
  onCommit,
  onCancel,
}: {
  range: RangeBoundaryValue;
  cellLabel: string;
  draft?: RangeDraft;
  editing: boolean;
  editValue?: RangeDraft;
  cellError?: string | null;
  disabled?: boolean;
  strings: Required<IntensityZonesMatrixTableStrings>;
  onOpen: () => void;
  onEditValue?: (draft: RangeDraft) => void;
  onCommit?: () => void;
  onCancel?: () => void;
}) {
  const currentEditValue = editValue ?? { lowerValue: '', upperValue: '' };
  const inputClass =
    'w-full min-w-0 rounded-[7px] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] px-[9px] py-1 font-mono text-[13px] font-bold tabular-nums text-[color:var(--color-text-strong)] outline-none focus:border-[color:var(--color-text-strong)]';

  if (!editing) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={onOpen}
        aria-label={`${strings.zones_edit_cell} · ${cellLabel}`}
        title={strings.zones_open_boundary_hint}
        className={cn(
          'flex h-[30px] w-full items-center rounded-[9px] border pl-3 pr-2.5 text-left font-mono text-[13px] tabular-nums transition-colors',
          draft
            ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
            : 'border-transparent bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-card-border)]',
        )}
      >
        {formatMatrixRange(range, draft)}
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-end gap-1.5">
        <label className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="text-[8.5px] font-bold uppercase leading-[1.4] tracking-[0.6px] text-[color:var(--color-label)]">
            {strings.zones_lower_label}
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={currentEditValue.lowerValue}
            aria-label={`${strings.zones_lower_label} · ${cellLabel}`}
            onChange={(event) =>
              onEditValue?.({
                ...currentEditValue,
                lowerValue: event.target.value,
              })
            }
            className={inputClass}
          />
        </label>
        <span aria-hidden className="pb-1.5 text-xs text-[color:var(--color-label)]">
          →
        </span>
        <label className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="text-[8.5px] font-bold uppercase leading-[1.4] tracking-[0.6px] text-[color:var(--color-label)]">
            {strings.zones_upper_label}
          </span>
          <input
            type="text"
            inputMode="decimal"
            value={currentEditValue.upperValue}
            aria-label={`${strings.zones_upper_label} · ${cellLabel}`}
            onChange={(event) =>
              onEditValue?.({
                ...currentEditValue,
                upperValue: event.target.value,
              })
            }
            className={inputClass}
          />
        </label>

        <span className="flex shrink-0 items-center gap-1 pb-[1px]">
          <button
            type="button"
            onClick={onCommit}
            aria-label={`${strings.zones_apply_cell} · ${cellLabel}`}
            className="inline-flex size-[26px] items-center justify-center rounded-[7px] bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]"
          >
            <Icon name="check" size={15} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onClick={onCancel}
            aria-label={`${strings.zones_cancel_cell} · ${cellLabel}`}
            className="inline-flex size-[26px] items-center justify-center rounded-[7px] border border-[color:var(--color-card-border)] text-[color:var(--color-text-muted)]"
          >
            <Icon name="x" size={15} strokeWidth={2.4} />
          </button>
        </span>
      </div>

      {cellError && (
        <span className="truncate font-mono text-[10.5px] leading-[1.4] text-[color:var(--color-danger)]">
          {cellError}
        </span>
      )}
    </div>
  );
}
