'use client';

import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { useSeasonVisibilityController } from './use-season-visibility';

export function SeasonVisibilityControl({ seasonId }: { seasonId: string }) {
  const d = useDict(PLANNING_DICTIONARIES).seasons.detail;
  const {
    visibility,
    visibilityLoading,
    visibilityError,
    visibilityChanging,
    visibilitySaved,
    onToggleVisibility,
  } = useSeasonVisibilityController(seasonId);

  return (
    <div className="flex items-center gap-2" data-testid="season-visibility-control">
      {visibilityLoading ? (
        <span className="text-xs text-[color:var(--color-text-muted)]">{d.visibility_loading}</span>
      ) : visibility ? (
        <>
          <span
            role="status"
            className="text-xs font-semibold text-[color:var(--color-text-muted)]"
          >
            {visibility.isPublic ? d.visibility_public : d.visibility_private}
          </span>
          <button
            type="button"
            aria-pressed={visibility.isPublic}
            aria-label={d.visibility_toggle}
            onClick={onToggleVisibility}
            disabled={visibilityChanging}
            className="rounded-[var(--radius-pill)] border border-[color:var(--color-border)] px-3 py-1 text-xs font-semibold text-[color:var(--color-text-strong)] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {visibilityChanging ? d.visibility_saving : d.visibility_toggle}
          </button>
          {visibilitySaved ? (
            <span role="status" className="text-xs text-[color:var(--color-success)]">
              {d.visibility_success}
            </span>
          ) : null}
          {visibilityError ? (
            <span role="alert" className="text-xs text-[color:var(--color-danger)]">
              {d.visibility_error}
            </span>
          ) : null}
        </>
      ) : visibilityError ? (
        <span role="alert" className="text-xs text-[color:var(--color-danger)]">
          {d.visibility_error}
        </span>
      ) : null}
    </div>
  );
}
