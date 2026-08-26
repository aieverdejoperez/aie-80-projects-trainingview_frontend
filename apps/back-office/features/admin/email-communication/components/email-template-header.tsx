import { Icon } from '@shared/ui';

type EmailTemplateHeaderProps = {
  title: string;
  description: string;
  notificationType: string;
  statusMessage: string | null;
  errorMessage: string | null;
  templateTypesError: string | null;
  saving: boolean;
  hasValidationErrors: boolean;
  validationErrors: string[];
  onSave: () => void;
  onReload: () => void;
};

export function EmailTemplateHeader({
  title,
  description,
  notificationType,
  statusMessage,
  errorMessage,
  templateTypesError,
  saving,
  hasValidationErrors,
  validationErrors,
  onSave,
  onReload,
}: EmailTemplateHeaderProps) {
  return (
    <header className="rounded-2xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-5 shadow-[var(--shadow-sm)]">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[color-mix(in_srgb,var(--color-primary)_12%,transparent)] text-[color:var(--color-olive)] shadow-xs">
            <Icon name="mail" size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="font-[family-name:var(--font-display)] text-xl font-bold tracking-tight text-[color:var(--color-text-strong)]">
                Comunicación por Email
              </h1>
              <span className="inline-flex items-center gap-1 rounded-md bg-[color:var(--color-surface-muted)] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-text-muted)] border border-[color:var(--color-border-soft)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-primary)]" />
                {notificationType}
              </span>
            </div>
            <p className="mt-1 text-[13px] leading-normal text-[color:var(--color-text-muted)] max-w-2xl">
              {description}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end md:self-center shrink-0">
          <button
            type="button"
            onClick={onReload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-2 text-xs font-semibold text-[color:var(--color-text-strong)] transition-all hover:bg-[color:var(--color-surface-muted)] active:scale-[0.98]"
          >
            <Icon name="rotate-cw" size={14} />
            Recargar
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving || hasValidationErrors}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[color:var(--color-primary)] px-4 py-2 text-xs font-semibold text-[color:var(--color-on-primary)] transition-all hover:opacity-90 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 shadow-xs"
          >
            <Icon
              name={saving ? 'loader-2' : 'check'}
              size={15}
              className={saving ? 'animate-spin' : ''}
            />
            {saving ? 'Guardando...' : 'Guardar cambios'}
          </button>
        </div>
      </div>

      {/* Status Alerts */}
      <div className="mt-3.5 space-y-2">
        {statusMessage && (
          <div className="flex items-center gap-2 rounded-lg border border-[color-mix(in_srgb,var(--color-accent)_30%,transparent)] bg-[color-mix(in_srgb,var(--color-accent)_10%,transparent)] px-3.5 py-2.5 text-xs text-[color:var(--color-text-strong)]">
            <Icon
              name="check-circle-2"
              size={16}
              className="text-[color:var(--color-olive)] shrink-0"
            />
            <span>{statusMessage}</span>
          </div>
        )}

        {errorMessage && (
          <div className="flex items-center gap-2 rounded-lg border border-[color-mix(in_srgb,var(--color-primary)_30%,transparent)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)] px-3.5 py-2.5 text-xs text-[color:var(--color-olive)]">
            <Icon name="alert-triangle" size={16} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {templateTypesError && (
          <div className="flex items-center gap-2 rounded-lg border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3.5 py-2.5 text-xs text-[color:var(--color-text-muted)]">
            <Icon name="info" size={16} className="shrink-0" />
            <span>{templateTypesError}</span>
          </div>
        )}

        {hasValidationErrors && (
          <div className="flex items-start gap-2.5 rounded-lg border border-[color:var(--color-primary-deep)] bg-[color-mix(in_srgb,var(--color-primary)_6%,transparent)] px-3.5 py-2.5 text-xs text-[color:var(--color-olive)]">
            <Icon name="alert-circle" size={16} className="mt-0.5 shrink-0" />
            <div>
              <span className="font-semibold">Errores de validación: </span>
              {validationErrors[0]}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
