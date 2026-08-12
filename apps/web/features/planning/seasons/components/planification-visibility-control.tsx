import type { PlanificationVisibilityResponse } from '../api/contracts/planification-visibility.contract';

type Props = {
  visibility?: PlanificationVisibilityResponse;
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
  };
  onChange: (value: boolean | null) => void;
};

export function PlanificationVisibilityControl({
  visibility,
  loading,
  error,
  changing,
  labels,
  onChange,
}: Props) {
  if (loading)
    return <span className="text-xs text-[color:var(--color-text-muted)]">{labels.loading}</span>;
  if (!visibility) {
    return error ? (
      <span role="alert" className="text-xs text-[color:var(--color-danger)]">
        {labels.error}
      </span>
    ) : null;
  }

  const value =
    visibility.configuredIsPublic === null
      ? 'inherit'
      : visibility.configuredIsPublic
        ? 'public'
        : 'private';
  const effectiveLabel = visibility.effectiveIsPublic ? labels.public : labels.private;

  return (
    <div className="flex items-center gap-2">
      <label className="text-xs font-semibold text-[color:var(--color-text-muted)]">
        <span className="sr-only">{labels.label}</span>
        <select
          aria-label={labels.label}
          value={value}
          disabled={changing}
          onChange={(event) => {
            const next = event.target.value;
            onChange(next === 'inherit' ? null : next === 'public');
          }}
          className="rounded-[var(--radius-pill)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 text-xs font-semibold text-[color:var(--color-text-strong)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <option value="inherit">
            {labels.inherit} ({effectiveLabel})
          </option>
          <option value="public">{labels.public}</option>
          <option value="private">{labels.private}</option>
        </select>
      </label>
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
