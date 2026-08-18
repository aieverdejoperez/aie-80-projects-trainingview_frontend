import { Icon } from '@shared/ui';

type EmailPlaceholdersBarProps = {
  placeholders: string[];
  activeFieldLabel: string;
  onInsertPlaceholder: (placeholder: string) => void;
};

export function EmailPlaceholdersBar({
  placeholders,
  activeFieldLabel,
  onInsertPlaceholder,
}: EmailPlaceholdersBarProps) {
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon name="sparkles" size={16} className="text-[color:var(--color-primary)]" />
          <h3 className="font-[family-name:var(--font-display)] text-xs font-bold uppercase tracking-wider text-[color:var(--color-text-strong)]">
            Variables dinámicas
          </h3>
        </div>
        <span className="font-mono text-[10px] text-[color:var(--color-text-faint)]">
          Campo activo:{' '}
          <strong className="text-[color:var(--color-text-muted)]">{activeFieldLabel}</strong>
        </span>
      </div>

      <p className="mt-1 text-[11.5px] text-[color:var(--color-text-muted)]">
        Haz clic en cualquier variable para insertarla en la posición del cursor del campo
        seleccionado.
      </p>

      <div className="mt-3 flex flex-wrap gap-2">
        {placeholders.length === 0 ? (
          <span className="text-[11px] font-mono text-[color:var(--color-text-faint)]">
            Sin variables registradas para esta plantilla.
          </span>
        ) : (
          placeholders.map((placeholder) => (
            <button
              key={placeholder}
              type="button"
              onClick={() => onInsertPlaceholder(placeholder)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-1.5 font-mono text-[11.5px] font-medium text-[color:var(--color-text-strong)] transition-all hover:border-[color:var(--color-primary)] hover:bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)] hover:text-[color:var(--color-primary-deep)] active:scale-95 shadow-xs"
              title={`Insertar {{${placeholder}}} en ${activeFieldLabel}`}
            >
              <Icon name="plus" size={12} className="text-[color:var(--color-primary)]" />
              <span>{`{{${placeholder}}}`}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
