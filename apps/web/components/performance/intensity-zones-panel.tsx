'use client';

// intensity-zones-panel.tsx — «Configuración de zonas de intensidad» (Figma 19742:38).
//
// Vive en `components/` (capa de composición) y no dentro de `features/performance`
// porque cablea OTRA feature: los datos son de `features/user-profile`.
//
// Refactorizado con arquitectura SDD:
//  - Lógica de modelo y pivote extraída a `intensity-zones-helpers.ts`
//  - Gestión de estado y mutaciones extraídas a `use-intensity-zones-controller.ts`
//  - Renderizado matricial delegado a `IntensityZonesMatrixTable` (@shared/ui/patterns)

import type { UserSportProfile } from '@/features/user-profile';
import { PERFORMANCE_DICTIONARIES } from '@/lib/i18n/dictionaries/performance';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Alert, Button, IntensityZonesMatrixTable, type MatrixSubzoneRow } from '@/shared/ui';
import { type ZonesDict, errorMessage, sportProfileLabel } from './intensity-zones-helpers';
import { useIntensityZonesController } from './use-intensity-zones-controller';

export {
  pivotZones,
  formatRange,
  hasRangeWarnings,
} from './intensity-zones-helpers';

export type {
  SubzoneRowModel,
  ZoneGroupModel,
  PivotedZones,
} from './intensity-zones-helpers';

export function IntensityZonesPanel() {
  const dict = useDict(PERFORMANCE_DICTIONARIES);

  return (
    <section
      data-component-id="CMP-R016-IntensityZonesPanel"
      className="flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)]"
    >
      <PanelBody dict={dict} />
    </section>
  );
}

function PanelBody({ dict }: { dict: ZonesDict }) {
  const controller = useIntensityZonesController({ dict });

  if (controller.sportsQuery.isError) {
    return (
      <LoadFailure
        title={dict.zones_load_error_title}
        message={errorMessage(controller.sportsQuery.error, dict.zones_load_error_title)}
        retryLabel={dict.zones_retry}
        onRetry={() => void controller.sportsQuery.refetch()}
      />
    );
  }

  if (controller.zonesQuery.isError) {
    return (
      <LoadFailure
        title={dict.zones_load_error_title}
        message={errorMessage(controller.zonesQuery.error, dict.zones_load_error_title)}
        retryLabel={dict.zones_retry}
        onRetry={() => void controller.zonesQuery.refetch()}
      />
    );
  }

  return (
    <IntensityZonesMatrixTable
      metrics={controller.mappedMetrics}
      groups={controller.mappedGroups}
      subzoneCount={controller.subzoneCount}
      dirtyCount={controller.dirtyCount}
      collapsed={controller.collapsed}
      drafts={controller.liveDrafts}
      editingCellId={controller.editingCellId}
      editValue={controller.editValue}
      cellError={controller.cellError}
      actionError={controller.actionError}
      saved={controller.saved}
      warn={controller.warn}
      busy={controller.busy}
      loading={controller.loading}
      titleOverride={dict.zones_panel_title}
      subtitleOverride={controller.activeProfile ? sportProfileLabel(controller.activeProfile) : ''}
      headerControls={
        controller.sports.length > 1 ? (
          <SportSwitch
            sports={controller.sports}
            activeId={controller.sportProfileId}
            dict={dict}
            onPick={(id) => {
              controller.setPickedProfileId(id);
              controller.resetEditingState();
            }}
          />
        ) : null
      }
      onToggleGroup={(num: number) =>
        controller.setCollapsed((prev) =>
          prev.includes(num) ? prev.filter((z) => z !== num) : [...prev, num],
        )
      }
      onAddZone={controller.handleAddZone}
      onAddSubzone={(num: number) => controller.handleAddSubzone(num)}
      onDeleteRow={(mRow: MatrixSubzoneRow) => {
        const fullRow = controller.groups
          .flatMap((g) => g.rows)
          .find((r) => r.zone.zoneId === mRow.id);
        if (fullRow) controller.handleDeleteRow(fullRow);
      }}
      onCellChange={(rowId, metricCode, value) =>
        controller.updateCellDraft(rowId, metricCode, value)
      }
      onOpenCell={(rowId: string, metricCode: string) => {
        const fullZone = controller.zones.find((z) => z.zoneId === rowId);
        if (fullZone) controller.openCell(fullZone, metricCode);
      }}
      onEditValue={controller.setEditValue}
      onCommitCell={(rowId: string, metricCode: string) => {
        const fullZone = controller.zones.find((z) => z.zoneId === rowId);
        if (fullZone) controller.commitCell(fullZone, metricCode);
      }}
      onCancelCell={() => {
        controller.resetEditingState();
      }}
      onSaveAll={() => void controller.saveAll()}
      onDiscardAll={controller.resetEditingState}
      getCellId={controller.getCellId}
    />
  );
}

function SportSwitch({
  sports,
  activeId,
  dict,
  onPick,
}: {
  sports: readonly UserSportProfile[];
  activeId: string | null;
  dict: ZonesDict;
  onPick: (sportProfileId: string) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-[10px] font-bold uppercase tracking-wide text-[color:var(--color-label)]">
        {dict.zones_sport_profile_label}
      </span>
      <ul className="flex flex-wrap gap-1.5">
        {sports.map((sport) => {
          const isActive = sport.sportProfileId === activeId;
          return (
            <li key={sport.sportProfileId}>
              <button
                type="button"
                aria-pressed={isActive}
                onClick={() => onPick(sport.sportProfileId)}
                className={cn(
                  'inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
                  isActive
                    ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                    : 'border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
                )}
              >
                {sportProfileLabel(sport)}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function LoadFailure({
  title,
  message,
  retryLabel,
  onRetry,
}: {
  title: string;
  message: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <Alert tone="danger" title={title}>
      <span className="flex flex-wrap items-center gap-3">
        <span>{message}</span>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          onClick={onRetry}
          eventId="performance.zones.retry"
        >
          {retryLabel}
        </Button>
      </span>
    </Alert>
  );
}
