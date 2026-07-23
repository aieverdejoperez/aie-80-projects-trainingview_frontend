import type { ActivityVisibilityResponse } from '../api/contracts/activity-visibility.contract';

type Props = {
  visibility?: ActivityVisibilityResponse;
  loading: boolean;
  error: boolean;
  changing: boolean;
  labels: {
    inherit: string;
    public: string;
    private: string;
    loading: string;
    saving: string;
    error: string;
    label: string;
    origin: Record<ActivityVisibilityResponse['resolvedFrom'], string>;
    safeDefault: string;
  };
  onChange: (value: boolean | null) => void;
};

export function ActivityVisibilityControl({
  visibility,
  loading,
  error,
  changing,
  labels,
  onChange,
}: Props) {
  if (loading)
    return <span className="text-xs text-[color:var(--color-text-muted)]">{labels.loading}</span>;
  if (!visibility)
    return error ? (
      <span role="alert" className="text-xs text-[color:var(--color-danger)]">
        {labels.error}
      </span>
    ) : null;

  const value =
    visibility.configuredIsPublic === null
      ? 'inherit'
      : visibility.configuredIsPublic
        ? 'public'
        : 'private';
  const effective = visibility.effectiveIsPublic ? labels.public : labels.private;
  const safe = visibility.resolvedFrom === 'safe_default';
  return (
    <div data-testid="activity-visibility-control" className="flex flex-col gap-1">
      <label className="text-xs font-semibold text-[color:var(--color-text-muted)]">
        <span className="sr-only">{labels.label}</span>
        <select
          aria-label={labels.label}
          value={value}
          disabled={changing}
          onChange={(event) =>
            onChange(event.target.value === 'inherit' ? null : event.target.value === 'public')
          }
          className="rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 text-xs font-semibold text-[color:var(--color-text-strong)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="inherit">
            {labels.inherit} ({effective})
          </option>
          <option value="public" disabled={safe}>
            {labels.public}
          </option>
          <option value="private">{labels.private}</option>
        </select>
      </label>
      <span role="status" className="text-xs text-[color:var(--color-text-muted)]">
        {labels.origin[visibility.resolvedFrom]} · {effective}
      </span>
      {safe ? (
        <span role="alert" className="text-xs text-[color:var(--color-warning)]">
          {labels.safeDefault}
        </span>
      ) : null}
      {changing ? (
        <span className="text-xs text-[color:var(--color-text-muted)]">{labels.saving}</span>
      ) : null}
      {error ? (
        <span role="alert" className="text-xs text-[color:var(--color-danger)]">
          {labels.error}
        </span>
      ) : null}
    </div>
  );
}
